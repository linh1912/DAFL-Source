using DAFL.Backend.Infrastructure.Data;

namespace DAFL.Backend.Common.Domain;

/// <summary>
/// Máy trạng thái đơn hàng (§4, đợt 13). Luồng chính:
/// Pending → Paid (PayOS webhook) → Confirmed → Preparing → Shipping → Delivered → Completed.
/// COD bỏ qua Paid: Pending → Confirmed. Lối tắt cho phép: Paid → Preparing, Confirmed → Shipping.
/// Hủy được từ Pending / Paid / Confirmed / Preparing (xem CustomerCanCancel / AdminCanCancel).
/// Expired chỉ do hệ thống đặt (ReservationCleanupWorker: Pending + PayOS quá 15 phút giữ chỗ) và là
/// trạng thái cuối, cùng với Cancelled và Completed. Mọi chuyển trạng thái (kể cả gọi API trực tiếp)
/// đều phải đi qua bảng này — nhảy trạng thái sai → 400.
/// </summary>
public static class OrderStateMachine
{
    public static readonly Dictionary<OrderStatus, OrderStatus[]> Allowed = new()
    {
        // PayOS: Pending → Paid do webhook; COD: Pending → Confirmed do admin.
        [OrderStatus.Pending] = new[] { OrderStatus.Paid, OrderStatus.Confirmed, OrderStatus.Cancelled, OrderStatus.Expired },
        [OrderStatus.Paid] = new[] { OrderStatus.Confirmed, OrderStatus.Preparing, OrderStatus.Cancelled },
        [OrderStatus.Confirmed] = new[] { OrderStatus.Preparing, OrderStatus.Shipping, OrderStatus.Cancelled },
        [OrderStatus.Preparing] = new[] { OrderStatus.Shipping, OrderStatus.Cancelled },
        [OrderStatus.Shipping] = new[] { OrderStatus.Delivered },
        [OrderStatus.Delivered] = new[] { OrderStatus.Completed, OrderStatus.ReturnRequested },
        [OrderStatus.Completed] = Array.Empty<OrderStatus>(),
        [OrderStatus.ReturnRequested] = new[] { OrderStatus.Delivered, OrderStatus.Cancelled },
        [OrderStatus.Cancelled] = Array.Empty<OrderStatus>(),
        [OrderStatus.Expired] = Array.Empty<OrderStatus>()
    };

    public static bool CanTransition(OrderStatus from, OrderStatus to)
        => Allowed.TryGetValue(from, out var targets) && targets.Contains(to);

    /// <summary>Khách tự hủy được từ Pending (COD) / Paid / Confirmed / Preparing (đợt 13, CN-08.3).
    /// Đơn Pending + PayOS (chưa thanh toán) không hủy tay được — tự Expired sau 15 phút giữ chỗ.
    /// Từ Shipping trở đi khách không hủy trực tuyến nữa (liên hệ hỗ trợ / trả hàng sau khi nhận).</summary>
    public static bool CustomerCanCancel(Order order)
        => order.Status is OrderStatus.Paid or OrderStatus.Confirmed or OrderStatus.Preparing
            || (order.Status == OrderStatus.Pending && order.PaymentMethod == "COD");

    /// <summary>Admin được hủy mọi trạng thái trước Shipping (§4).</summary>
    public static bool AdminCanCancel(Order order)
        => order.Status is OrderStatus.Pending or OrderStatus.Paid or OrderStatus.Confirmed or OrderStatus.Preparing;

    /// <summary>Chuyển sang Shipping bắt buộc có đơn vị vận chuyển + mã vận đơn 6–30 ký tự (§4).</summary>
    public static string? ValidateShippingRequirements(OrderStatus to, string? carrier, string? trackingCode)
    {
        if (to != OrderStatus.Shipping) return null;
        if (string.IsNullOrWhiteSpace(carrier)) return "Vui lòng nhập đơn vị vận chuyển.";
        if (string.IsNullOrWhiteSpace(trackingCode) || trackingCode.Trim().Length < 6 || trackingCode.Trim().Length > 30)
            return "Mã vận đơn phải có từ 6 đến 30 ký tự.";
        return null;
    }
}
