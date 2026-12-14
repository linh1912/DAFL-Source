using DAFL.Backend.Common;
using DAFL.Backend.Features.Orders.GetOrderHistory;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Orders;

public record ListAdminOrdersQuery(
    string? Status, DateTime? From, DateTime? To, string? PaymentMethod,
    string? Search, bool? HasVoucher, bool? HasPoints, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<AdminOrderListDto>>>;

public class ListAdminOrdersQueryHandler : IRequestHandler<ListAdminOrdersQuery, ApiResponse<List<AdminOrderListDto>>>
{
    private readonly AppDbContext _db;
    public ListAdminOrdersQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminOrderListDto>>> Handle(ListAdminOrdersQuery request, CancellationToken ct)
    {
        var query = _db.Orders.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Status) && Enum.TryParse<OrderStatus>(request.Status.Trim(), true, out var st))
            query = query.Where(o => o.Status == st);
        if (request.From.HasValue)
        {
            var fromUtc = request.From.Value.Kind == DateTimeKind.Utc
                ? request.From.Value
                : DateTime.SpecifyKind(request.From.Value, DateTimeKind.Utc);
            query = query.Where(o => o.CreatedAt >= fromUtc);
        }
        if (request.To.HasValue)
        {
            var toUtc = request.To.Value.Kind == DateTimeKind.Utc
                ? request.To.Value
                : DateTime.SpecifyKind(request.To.Value, DateTimeKind.Utc);
            query = query.Where(o => o.CreatedAt <= toUtc);
        }
        if (!string.IsNullOrWhiteSpace(request.PaymentMethod)) query = query.Where(o => o.PaymentMethod == request.PaymentMethod.Trim());
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLower();
            query = query.Where(o => (o.OrderDisplayCode != null && o.OrderDisplayCode.ToLower().Contains(s))
                || o.CustomerName.ToLower().Contains(s) || o.CustomerEmail.ToLower().Contains(s)
                || o.Items.Any(i => i.ProductName.ToLower().Contains(s)));
        }
        if (request.HasVoucher == true) query = query.Where(o => o.VoucherCode != null || o.FreeShipVoucherCode != null);
        if (request.HasPoints == true) query = query.Where(o => o.PointsUsed > 0);
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var orders = await query.OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return ApiResponse<List<AdminOrderListDto>>.Ok(orders.Select(o => new AdminOrderListDto(
            o.Id, o.OrderDisplayCode, o.OrderCode, o.CustomerName, o.CustomerEmail, o.CustomerPhone,
            o.Status.ToString(), OrderStatusLabels.For(o.Status, o.PaymentMethod), o.PaymentMethod,
            o.TotalAmount, o.SubTotal, o.DiscountAmount, o.VoucherCode, o.PointsUsed, o.CreatedAt)).ToList());
    }
}
