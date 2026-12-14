using DAFL.Backend.Common;
using DAFL.Backend.Features.Orders.GetOrderHistory;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Orders;

public record GetAdminOrderDetailQuery(Guid OrderId) : IRequest<ApiResponse<AdminOrderDetailDto?>>;

public class GetAdminOrderDetailQueryHandler : IRequestHandler<GetAdminOrderDetailQuery, ApiResponse<AdminOrderDetailDto?>>
{
    private readonly AppDbContext _db;
    public GetAdminOrderDetailQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminOrderDetailDto?>> Handle(GetAdminOrderDetailQuery request, CancellationToken ct)
    {
        var order = await _db.Orders.AsNoTracking().Include(o => o.Items).Include(o => o.StatusHistories)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId, ct);
        if (order == null) return ApiResponse<AdminOrderDetailDto?>.Ok(null, "Không tìm thấy đơn hàng.");
        var dto = new OrderHistoryDto(
            order.Id, order.OrderCode, order.CustomerName, order.CustomerEmail, order.CustomerPhone,
            order.ShippingAddress, order.SubTotal, order.DiscountAmount, order.VoucherCode,
            order.TotalAmount, order.Status.ToString(), order.CreatedAt, order.PayOSCheckoutUrl,
            order.Items.Select(i => new OrderItemHistoryDto(i.Id, i.ProductId, i.ProductName, i.ProductImageUrl, i.UnitPrice, i.Quantity)).ToList(),
            order.StatusHistories.OrderBy(h => h.Timestamp).Select(h => new OrderStatusHistoryDto(h.Status, h.Note, h.Timestamp)).ToList(),
            order.OrderDisplayCode, order.PaymentMethod, order.ShippingFee,
            OrderStatusLabels.For(order.Status, order.PaymentMethod), order.CancelReason,
            order.ShipProvinceCode, order.ShipProvinceName, order.ShipDistrictCode, order.ShipDistrictName,
            order.ShipWardCode, order.ShipWardName, order.ShipDetailAddress, order.ShipNote, order.AddressBookId,
            order.PointsUsed, order.PointsDiscount, order.PointsEarned, order.FreeShipVoucherCode,
            order.TrackingCode, order.Carrier, order.DeliveredAt, order.CompletedAt);
        return ApiResponse<AdminOrderDetailDto?>.Ok(new AdminOrderDetailDto(dto, order.InternalNote, order.UserId));
    }
}
