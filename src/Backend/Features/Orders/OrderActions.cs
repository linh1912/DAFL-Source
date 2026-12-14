using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Features.Orders.GetOrderHistory;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Orders;

// ---------- Hành động của khách trên đơn (§8.1/§8.2/§9.2) ----------

/// <summary>Khách bấm "Đã nhận hàng" (Delivered → Completed): cộng điểm + xét hạng (§4).</summary>
public record ConfirmReceivedCommand(Guid UserId, Guid OrderId) : IRequest<ApiResponse<string>>;

public class ConfirmReceivedCommandHandler : IRequestHandler<ConfirmReceivedCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public ConfirmReceivedCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(ConfirmReceivedCommand request, CancellationToken ct)
    {
        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == request.OrderId, ct);
        if (order == null || order.UserId != request.UserId)
            return ApiResponse<string>.Fail("Không tìm thấy đơn hàng.");
        if (order.Status != OrderStatus.Delivered)
            return ApiResponse<string>.Fail("Chỉ xác nhận đã nhận hàng khi đơn đang ở trạng thái Đã giao.");
        var now = DateTime.UtcNow;
        order.Status = OrderStatus.Completed;
        _db.OrderStatusHistories.Add(new OrderStatusHistory
        {
            Id = Guid.NewGuid(), OrderId = order.Id, Status = OrderStatus.Completed,
            PreviousStatus = OrderStatus.Delivered, ChangedByUserId = request.UserId,
            Note = "Khách hàng xác nhận đã nhận hàng.", Timestamp = now
        });
        await OrderCompletion.ApplyCompletionAsync(_db, order, now, ct);
        await _db.SaveChangesAsync(ct);
        var msg = order.PointsEarned > 0
            ? $"Cảm ơn bạn! Đơn đã hoàn tất và bạn nhận được {order.PointsEarned} điểm."
            : "Cảm ơn bạn! Đơn đã hoàn tất.";
        return ApiResponse<string>.Ok(msg);
    }
}

// ---------- Trả hàng / hoàn tiền ghi nhận (§9.2) ----------

public record ReturnRequestDto(
    Guid Id, Guid OrderId, string? OrderDisplayCode, Guid ProductId, string ProductName,
    int Quantity, string Reason, string? Note, string Status, string? AdminNote,
    decimal RefundAmount, string? RefundStatus, DateTime CreatedAt, Guid? RefundId = null);

public record CreateReturnRequestCommand(
    Guid UserId, Guid OrderId, Guid ProductId, int Quantity, string Reason, string? Note)
    : IRequest<ApiResponse<ReturnRequestDto>>;

public class CreateReturnRequestCommandValidator : AbstractValidator<CreateReturnRequestCommand>
{
    public CreateReturnRequestCommandValidator()
    {
        RuleFor(x => x.Quantity).GreaterThan(0).WithMessage("Số lượng trả phải lớn hơn 0.");
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500).WithMessage("Vui lòng chọn/nhập lý do trả hàng.");
        RuleFor(x => x.Note).MaximumLength(1000).WithMessage("Ghi chú tối đa 1000 ký tự.");
    }
}

public class CreateReturnRequestCommandHandler : IRequestHandler<CreateReturnRequestCommand, ApiResponse<ReturnRequestDto>>
{
    private readonly AppDbContext _db;
    public CreateReturnRequestCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<ReturnRequestDto>> Handle(CreateReturnRequestCommand request, CancellationToken ct)
    {
        var requester = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == request.UserId, ct);
        if (requester == null || requester.Role != "Customer")
            return ApiResponse<ReturnRequestDto>.Fail("Chỉ khách hàng mới được tạo yêu cầu trả hàng.");

        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == request.OrderId, ct);
        if (order == null || order.UserId != request.UserId)
            return ApiResponse<ReturnRequestDto>.Fail("Không tìm thấy đơn hàng.");
        // Chỉ cho phép tạo yêu cầu trả hàng đối với đơn Đã giao / Hoàn tất trong vòng 7 ngày (§9.2).
        var eligibleRefTime = order.DeliveredAt ?? order.CompletedAt ?? order.CreatedAt;
        if ((order.Status != OrderStatus.Delivered && order.Status != OrderStatus.Completed)
            || eligibleRefTime.AddDays(7) < DateTime.UtcNow)
            return ApiResponse<ReturnRequestDto>.Fail("Chỉ khách hàng mới có thể yêu cầu trả hàng đối với đơn đã nhận / hoàn tất trong vòng 7 ngày.");
        var item = order.Items.FirstOrDefault(i => i.ProductId == request.ProductId);
        if (item == null)
            return ApiResponse<ReturnRequestDto>.Fail("Sản phẩm không thuộc đơn hàng này.");
        if (request.Quantity > item.Quantity)
            return ApiResponse<ReturnRequestDto>.Fail("Số lượng trả không được vượt số lượng đã mua.");
        var alreadyReturned = await _db.ReturnRequests
            .Where(r => r.OrderId == order.Id && r.ProductId == request.ProductId && r.Status != "Rejected")
            .SumAsync(r => (int?)r.Quantity, ct) ?? 0;
        if (alreadyReturned + request.Quantity > item.Quantity)
            return ApiResponse<ReturnRequestDto>.Fail("Sản phẩm này đã được yêu cầu trả trước đó.");

        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            var now = DateTime.UtcNow;
            var ret = new ReturnRequest
            {
                Id = Guid.NewGuid(), OrderId = order.Id, UserId = request.UserId,
                ProductId = item.ProductId, ProductName = item.ProductName,
                Quantity = request.Quantity, Reason = request.Reason.Trim(), Note = request.Note?.Trim(),
                Status = "Pending", CreatedAt = now
            };
            _db.ReturnRequests.Add(ret);
            var prevStatus = order.Status;
            order.Status = OrderStatus.ReturnRequested;
            _db.OrderStatusHistories.Add(new OrderStatusHistory
            {
                Id = Guid.NewGuid(), OrderId = order.Id, Status = OrderStatus.ReturnRequested,
                PreviousStatus = prevStatus, ChangedByUserId = request.UserId,
                Note = $"Khách yêu cầu trả hàng: {item.ProductName} × {request.Quantity}. Lý do: {request.Reason.Trim()}",
                Timestamp = now
            });
            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return ApiResponse<ReturnRequestDto>.Ok(ToDto(ret, order.OrderDisplayCode, 0, null, null),
                "Đã gửi yêu cầu trả hàng. Quản trị viên sẽ xem xét và phản hồi.");
        });
    }

    public static ReturnRequestDto ToDto(ReturnRequest r, string? displayCode, decimal refundAmount, string? refundStatus, Guid? refundId) => new(
        r.Id, r.OrderId, displayCode, r.ProductId, r.ProductName, r.Quantity, r.Reason, r.Note,
        r.Status, r.AdminNote, refundAmount, refundStatus, r.CreatedAt, refundId);
}

public record ListReturnRequestsQuery(Guid? UserId, Guid? OrderId, string? Status, bool AdminView = false)
    : IRequest<ApiResponse<List<ReturnRequestDto>>>;

public class ListReturnRequestsQueryHandler : IRequestHandler<ListReturnRequestsQuery, ApiResponse<List<ReturnRequestDto>>>
{
    private readonly AppDbContext _db;
    public ListReturnRequestsQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<ReturnRequestDto>>> Handle(ListReturnRequestsQuery request, CancellationToken ct)
    {
        var query = _db.ReturnRequests.AsNoTracking().Include(r => r.Order).Include(r => r.Refunds).AsQueryable();
        if (!request.AdminView && request.UserId.HasValue) query = query.Where(r => r.UserId == request.UserId.Value);
        if (request.OrderId.HasValue) query = query.Where(r => r.OrderId == request.OrderId.Value);
        if (!string.IsNullOrWhiteSpace(request.Status)) query = query.Where(r => r.Status == request.Status.Trim());
        var list = await query.OrderByDescending(r => r.CreatedAt).Take(100).ToListAsync(ct);
        return ApiResponse<List<ReturnRequestDto>>.Ok(list.Select(r =>
        {
            var refund = r.Refunds.OrderByDescending(x => x.CreatedAt).FirstOrDefault();
            return CreateReturnRequestCommandHandler.ToDto(r, r.Order?.OrderDisplayCode,
                refund?.Amount ?? 0, refund?.Status, refund?.Id);
        }).ToList());
    }
}

/// <summary>Hóa đơn (§8.1): dữ liệu snapshot của đơn lúc mua (giá/voucher/điểm lấy từ lúc mua, không lấy giá hiện tại).
/// Chưa xuất PDF — FE dùng dữ liệu này để hiển thị/in hóa đơn.</summary>
public record InvoiceDto(
    string? OrderDisplayCode, long OrderCode, DateTime CreatedAt, string CustomerName, string CustomerEmail,
    string CustomerPhone, string ShippingAddress, string PaymentMethod, string Status, string StatusLabel,
    List<OrderItemHistoryDto> Items, decimal SubTotal, decimal DiscountAmount, string? VoucherCode,
    int PointsUsed, decimal PointsDiscount, int PointsEarned, decimal ShippingFee, decimal TotalAmount);

public record GetInvoiceQuery(Guid UserId, Guid OrderId) : IRequest<ApiResponse<InvoiceDto?>>;

public class GetInvoiceQueryHandler : IRequestHandler<GetInvoiceQuery, ApiResponse<InvoiceDto?>>
{
    private readonly AppDbContext _db;
    public GetInvoiceQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<InvoiceDto?>> Handle(GetInvoiceQuery request, CancellationToken ct)
    {
        var order = await _db.Orders.AsNoTracking().Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId && o.UserId == request.UserId, ct);
        if (order == null) return ApiResponse<InvoiceDto?>.Ok(null, "Không tìm thấy đơn hàng.");
        return ApiResponse<InvoiceDto?>.Ok(new InvoiceDto(
            order.OrderDisplayCode, order.OrderCode, order.CreatedAt, order.CustomerName, order.CustomerEmail,
            order.CustomerPhone, order.ShippingAddress, order.PaymentMethod, order.Status.ToString(),
            OrderStatusLabels.For(order.Status, order.PaymentMethod),
            order.Items.Select(i => new OrderItemHistoryDto(i.Id, i.ProductId, i.ProductName, i.ProductImageUrl, i.UnitPrice, i.Quantity)).ToList(),
            order.SubTotal, order.DiscountAmount, order.VoucherCode, order.PointsUsed, order.PointsDiscount,
            order.PointsEarned, order.ShippingFee, order.TotalAmount));
    }
}
