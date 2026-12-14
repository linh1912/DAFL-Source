using DAFL.Backend.Common;
using DAFL.Backend.Common.Domain;
using DAFL.Backend.Features.Orders;
using DAFL.Backend.Features.Orders.GetOrderHistory;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Orders;

/// <summary>Đổi trạng thái đơn theo máy trạng thái §4. Mọi lần chuyển đều ghi OrderStatusHistory + AuditLog.</summary>
public record ChangeOrderStatusCommand(
    Guid OrderId, Guid AdminId, string ToStatus, string? Carrier, string? TrackingCode,
    string? Note, string? InternalNote) : IRequest<ApiResponse<string>>;

public class ChangeOrderStatusCommandValidator : AbstractValidator<ChangeOrderStatusCommand>
{
    public ChangeOrderStatusCommandValidator()
    {
        RuleFor(x => x.ToStatus).NotEmpty().WithMessage("Vui lòng chọn trạng thái mới.")
            .Must(s => Enum.TryParse<OrderStatus>(s, true, out _)).WithMessage("Trạng thái không hợp lệ.");
        RuleFor(x => x.Note).MaximumLength(500).WithMessage("Ghi chú tối đa 500 ký tự.");
        RuleFor(x => x.InternalNote).MaximumLength(500).WithMessage("Ghi chú nội bộ tối đa 500 ký tự.");
    }
}

public class ChangeOrderStatusCommandHandler : IRequestHandler<ChangeOrderStatusCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public ChangeOrderStatusCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(ChangeOrderStatusCommand request, CancellationToken ct)
    {
        var to = Enum.Parse<OrderStatus>(request.ToStatus, true);
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == request.OrderId, ct);
                if (order == null)
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail("Không tìm thấy đơn hàng.");
                }

                if (to == OrderStatus.ReturnRequested)
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail("Chỉ khách hàng mới được tạo yêu cầu trả hàng. Quản trị viên chỉ duyệt hoặc từ chối tại mục Trả hàng.");
                }

                if (!OrderStateMachine.CanTransition(order.Status, to))
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail($"Chuyển trạng thái không hợp lệ: không thể chuyển từ {OrderStatusLabels.For(order.Status, order.PaymentMethod)} sang {OrderStatusLabels.For(to, order.PaymentMethod)}.");
                }

                if (OrderStateMachine.ValidateShippingRequirements(to, request.Carrier, request.TrackingCode) is { } shipError)
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail(shipError);
                }

                var oldStatus = order.Status;
                var now = DateTime.UtcNow;
                order.Status = to;
                if (to == OrderStatus.Shipping)
                {
                    order.Carrier = request.Carrier!.Trim();
                    order.TrackingCode = request.TrackingCode!.Trim();
                }
                if (to == OrderStatus.Delivered)
                {
                    order.DeliveredAt = now;
                    // Đơn COD: tại bước Đã giao mới ghi nhận đã thanh toán (§4).
                    if (order.PaymentMethod == "COD")
                    {
                        _db.PaymentTransactions.Add(new PaymentTransaction
                        {
                            Id = Guid.NewGuid(), OrderId = order.Id, OrderCode = order.OrderCode,
                            Amount = order.TotalAmount, Status = "PAID_COD_DELIVERED", CreatedAt = now
                        });
                    }
                }
                if (!string.IsNullOrWhiteSpace(request.InternalNote)) order.InternalNote = request.InternalNote.Trim();

                _db.OrderStatusHistories.Add(new OrderStatusHistory
                {
                    Id = Guid.NewGuid(), OrderId = order.Id, Status = to, PreviousStatus = oldStatus,
                    ChangedByUserId = request.AdminId,
                    Note = string.IsNullOrWhiteSpace(request.Note)
                        ? $"Admin chuyển trạng thái: {OrderStatusLabels.For(oldStatus, order.PaymentMethod)} → {OrderStatusLabels.For(to, order.PaymentMethod)}"
                        : request.Note.Trim(),
                    Timestamp = now
                });

                // Đơn Completed: cộng điểm + tính chi tiêu nâng hạng (§5.2/§5.3). Chỉ cộng 1 lần.
                if (to == OrderStatus.Completed && order.CompletedAt == null)
                {
                    await OrderCompletion.ApplyCompletionAsync(_db, order, now, ct);
                }

                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
                return ApiResponse<string>.Ok($"Đã chuyển đơn sang trạng thái {OrderStatusLabels.For(to, order.PaymentMethod)}.");
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync(ct);
                return ApiResponse<string>.Fail("Không thể đổi trạng thái đơn hàng: " + ex.Message);
            }
        });
    }
}
