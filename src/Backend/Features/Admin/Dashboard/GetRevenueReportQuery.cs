using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Dashboard;

public record GetRevenueReportQuery(DateTime? From, DateTime? To) : IRequest<ApiResponse<RevenueReportDto>>;

public class GetRevenueReportQueryHandler : IRequestHandler<GetRevenueReportQuery, ApiResponse<RevenueReportDto>>
{
    private readonly AppDbContext _db;
    public GetRevenueReportQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<RevenueReportDto>> Handle(GetRevenueReportQuery request, CancellationToken ct)
    {
        var to = GetAdminDashboardQueryHandler.ToUtcDayEnd(request.To ?? DateTime.UtcNow);
        var from = GetAdminDashboardQueryHandler.ToUtcDayStart(request.From ?? DateTime.UtcNow.AddDays(-30));
        if (to < from)
        {
            var prevTo = to;
            from = GetAdminDashboardQueryHandler.ToUtcDayStart(prevTo);
            to = GetAdminDashboardQueryHandler.ToUtcDayEnd(from);
        }
        var revenueStatuses = new[] { OrderStatus.Paid, OrderStatus.Confirmed, OrderStatus.Preparing, OrderStatus.Shipping, OrderStatus.Delivered, OrderStatus.Completed };

        var orders = await _db.Orders.Where(o => o.CreatedAt >= from && o.CreatedAt <= to).ToListAsync(ct);
        var paidOrders = orders.Where(o => revenueStatuses.Contains(o.Status)).ToList();
        var byDay = paidOrders.GroupBy(o => o.CreatedAt.Date).OrderBy(g => g.Key)
            .Select(g => new DailyRevenueDto(g.Key, g.Sum(o => o.TotalAmount), g.Count())).ToList();
        var topProductsRaw = await _db.OrderItems
            .AsNoTracking()
            .Where(i => i.Order != null && revenueStatuses.Contains(i.Order.Status)
                && i.Order.CreatedAt >= from && i.Order.CreatedAt <= to)
            .GroupBy(i => new { i.ProductId, i.ProductName })
            .Select(g => new
            {
                g.Key.ProductId,
                g.Key.ProductName,
                Quantity = g.Sum(i => i.Quantity),
                Revenue = g.Sum(i => i.UnitPrice * i.Quantity)
            })
            .OrderByDescending(x => x.Quantity)
            .Take(10)
            .ToListAsync(ct);

        var topProducts = topProductsRaw
            .Select(x => new TopProductDto(x.ProductId, x.ProductName, x.Quantity, x.Revenue))
            .ToList();

        var total = orders.Count;
        var cancelled = orders.Count(o => o.Status == OrderStatus.Cancelled);
        var voucherOrders = paidOrders.Count(o => !string.IsNullOrEmpty(o.VoucherCode) || !string.IsNullOrEmpty(o.FreeShipVoucherCode));
        return ApiResponse<RevenueReportDto>.Ok(new RevenueReportDto(
            byDay, topProducts, total, cancelled,
            total == 0 ? 0 : Math.Round(100m * cancelled / total, 1),
            voucherOrders,
            paidOrders.Count == 0 ? 0 : Math.Round(100m * voucherOrders / paidOrders.Count, 1)));
    }
}
