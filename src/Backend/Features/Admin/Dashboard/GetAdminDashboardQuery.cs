using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Dashboard;

public record GetAdminDashboardQuery : IRequest<ApiResponse<AdminDashboardDto>>;

public class GetAdminDashboardQueryHandler : IRequestHandler<GetAdminDashboardQuery, ApiResponse<AdminDashboardDto>>
{
    private readonly AppDbContext _db;
    public GetAdminDashboardQueryHandler(AppDbContext db) => _db = db;

    internal static DateTime ToUtcDayStart(DateTime dt) =>
        new(dt.Year, dt.Month, dt.Day, 0, 0, 0, DateTimeKind.Utc);

    internal static DateTime ToUtcDayEnd(DateTime dt) =>
        new DateTime(dt.Year, dt.Month, dt.Day, 0, 0, 0, DateTimeKind.Utc).AddDays(1).AddTicks(-1);

    internal static DateTime SpecifyUtc(DateTime dt) =>
        dt.Kind == DateTimeKind.Utc ? dt : DateTime.SpecifyKind(dt, DateTimeKind.Utc);

    public async Task<ApiResponse<AdminDashboardDto>> Handle(GetAdminDashboardQuery request, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var today = ToUtcDayStart(now);
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        // Doanh thu chỉ tính đơn đã trả / đang xử lý / đã giao — không tính đơn hủy/hết hạn/chờ thanh toán (§3).
        var revenueStatuses = new[] { OrderStatus.Paid, OrderStatus.Confirmed, OrderStatus.Preparing, OrderStatus.Shipping, OrderStatus.Delivered, OrderStatus.Completed };

        // Cộng ở client: SQLite không Sum được decimal phía server (Postgres thì được).
        var revenueToday = (await _db.Orders.Where(o => revenueStatuses.Contains(o.Status) && o.CreatedAt >= today)
            .Select(o => o.TotalAmount).ToListAsync(ct)).Sum();
        var revenueMonth = (await _db.Orders.Where(o => revenueStatuses.Contains(o.Status) && o.CreatedAt >= monthStart)
            .Select(o => o.TotalAmount).ToListAsync(ct)).Sum();
        var pending = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Pending || o.Status == OrderStatus.Paid, ct);
        var newCustomers = await _db.Users.CountAsync(u => u.Role == "Customer" && u.CreatedAt >= now.AddDays(-30), ct);
        var byStatus = await _db.Orders.GroupBy(o => o.Status).Select(g => new { g.Key, Count = g.Count() }).ToListAsync(ct);
        var lowStock = await _db.Products.Where(p => p.IsActive && !p.IsDeleted && p.Stock - p.ReservedStock < 5)
            .OrderBy(p => p.Stock).Take(10)
            .Select(p => new LowStockDto(p.Id, p.Name, p.Stock - p.ReservedStock)).ToListAsync(ct);
        var expiringVouchers = await _db.Vouchers
            .Where(v => v.IsActive && v.MaxUses.HasValue && (double)v.UsedCount / v.MaxUses.Value >= 0.8)
            .Select(v => new ExpiringVoucherDto(v.Code, v.UsedCount, v.MaxUses, v.ExpiryDate)).ToListAsync(ct);

        return ApiResponse<AdminDashboardDto>.Ok(new AdminDashboardDto(
            revenueToday, revenueMonth, pending, newCustomers,
            byStatus.ToDictionary(x => x.Key.ToString(), x => x.Count),
            lowStock, expiringVouchers));
    }
}
