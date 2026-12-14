using DAFL.Backend.Common;
using DAFL.Backend.Common.Domain;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Orders;

/// <summary>Admin hủy đơn (§4): mọi trạng thái trước Shipping; bắt buộc có lý do; hoàn kho + hoàn điểm + nhả voucher đúng 1 lần.</summary>
public record AdminCancelOrderCommand(Guid OrderId, Guid AdminId, string Reason) : IRequest<ApiResponse<string>>;

public class AdminCancelOrderCommandValidator : AbstractValidator<AdminCancelOrderCommand>
{
    public AdminCancelOrderCommandValidator()
    {
        RuleFor(x => x.Reason).NotEmpty().WithMessage("Vui lòng chọn/nhập lý do hủy đơn.")
            .MaximumLength(500).WithMessage("Lý do hủy tối đa 500 ký tự.");
    }
}

public class AdminCancelOrderCommandHandler : IRequestHandler<AdminCancelOrderCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public AdminCancelOrderCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(AdminCancelOrderCommand request, CancellationToken ct)
    {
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
                if (!OrderStateMachine.AdminCanCancel(order))
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail("Đơn hàng ở trạng thái này không thể hủy nữa.");
                }

                // Hoàn kho: kho đã trừ thật (COD / PayOS đã Paid) thì cộng lại; PayOS đang giữ chỗ thì nhả giữ chỗ.
                foreach (var item in order.Items)
                {
                    var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == item.ProductId, ct);
                    if (product == null) continue;
                    if (order.StockDeducted) product.Stock += item.Quantity;
                    else product.ReservedStock = Math.Max(0, product.ReservedStock - item.Quantity);
                }

                // Hoàn điểm đã dùng + nhả lượt voucher (idempotent, §11.2).
                await MembershipService.ReleaseOrderBenefitsAsync(_db, order, ct);
                // Đơn đã Paid: chuyển sang chờ hoàn tiền ghi nhận (§9.2) — không tự hoàn tiền qua PayOS.
                var wasPaid = order.Status == OrderStatus.Paid
                    || (order.PaymentMethod == "PayOS" && order.StockDeducted);
                var oldStatus = order.Status;
                order.Status = OrderStatus.Cancelled;
                order.CancelReason = request.Reason.Trim();
                order.CancelledAt = DateTime.UtcNow;
                _db.OrderStatusHistories.Add(new OrderStatusHistory
                {
                    Id = Guid.NewGuid(), OrderId = order.Id, Status = OrderStatus.Cancelled,
                    PreviousStatus = oldStatus, ChangedByUserId = request.AdminId,
                    Note = $"Admin hủy đơn. Lý do: {request.Reason.Trim()}" +
                        (wasPaid ? " Đơn đã thanh toán — chuyển sang chờ hoàn tiền ghi nhận (xem mục Trả hàng/Hoàn tiền)." : ""),
                    Timestamp = DateTime.UtcNow
                });

                await _db.SaveChangesAsync(ct);
                await tx.CommitAsync(ct);
                return ApiResponse<string>.Ok("Đã hủy đơn hàng và hoàn kho/điểm/voucher (nếu có).");
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync(ct);
                return ApiResponse<string>.Fail("Không thể hủy đơn hàng: " + ex.Message);
            }
        });
    }
}
