using DAFL.Backend.Features.Orders.GetOrderHistory;

namespace DAFL.Backend.Features.Admin.Orders;

public record AdminOrderListDto(
    Guid Id, string? OrderDisplayCode, long OrderCode, string CustomerName, string CustomerEmail,
    string CustomerPhone, string Status, string StatusLabel, string PaymentMethod,
    decimal TotalAmount, decimal SubTotal, decimal DiscountAmount, string? VoucherCode,
    int PointsUsed, DateTime CreatedAt);

public record AdminOrderDetailDto(OrderHistoryDto Order, string? InternalNote, Guid? UserId);
