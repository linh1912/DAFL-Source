using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Returns;

/// <summary>
/// Admin duyệt trả hàng (§9.2): hoàn kho cho sản phẩm đủ điều kiện bán lại, trừ điểm đã cộng tương ứng,
/// hoàn điểm đã dùng, nhả lượt voucher nếu trả toàn bộ, tạo RefundRecord "Chờ hoàn tiền".
/// Từ chối: bắt buộc ghi lý do, đơn quay về Delivered.
/// </summary>
public record ResolveReturnRequestCommand(Guid ReturnId, Guid AdminId, bool Approve, string? AdminNote)
    : IRequest<ApiResponse<string>>;

public class ResolveReturnRequestCommandValidator : AbstractValidator<ResolveReturnRequestCommand>
{
    public ResolveReturnRequestCommandValidator()
    {
        RuleFor(x => x.AdminNote).NotEmpty().When(x => !x.Approve)
            .WithMessage("Từ chối yêu cầu trả hàng bắt buộc phải ghi lý do.");
        RuleFor(x => x.AdminNote).MaximumLength(500).WithMessage("Ghi chú tối đa 500 ký tự.");
    }
}

public class ResolveReturnRequestCommandHandler : IRequestHandler<ResolveReturnRequestCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public ResolveReturnRequestCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(ResolveReturnRequestCommand request, CancellationToken ct)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                var ret = await _db.ReturnRequests.Include(r => r.Order).ThenInclude(o => o!.Items)
                    .FirstOrDefaultAsync(r => r.Id == request.ReturnId, ct);
                if (ret == null || ret.Order == null)
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail("Không tìm thấy yêu cầu trả hàng.");
                }
                if (ret.Status != "Pending")
                {
                    await tx.RollbackAsync(ct);
                    return ApiResponse<string>.Fail("Yêu cầu trả hàng đã được xử lý trước đó.");
                }
                var order = ret.Order;
                var now = DateTime.UtcNow;

                if (!request.Approve)
                {
                    var rejectedTarget = order.CompletedAt.HasValue ? OrderStatus.Completed : OrderStatus.Delivered;
                    ret.Status = "Rejected";
                    ret.AdminNote = request.AdminNote!.Trim();
                    ret.ResolvedAt = now;
                    order.Status = rejectedTarget;
                    _db.OrderStatusHistories.Add(new OrderStatusHistory
                    {
                        Id = Guid.NewGuid(), OrderId = order.Id, Status = rejectedTarget,
                        PreviousStatus = OrderStatus.ReturnRequested, ChangedByUserId = request.AdminId,
                        Note = $"Admin từ chối yêu cầu trả hàng ({ret.ProductName}). Lý do: {request.AdminNote.Trim()}",
                        Timestamp = now
                    });
                    await _db.SaveChangesAsync(ct);
                    await tx.CommitAsync(ct);
                    return ApiResponse<string>.Ok($"Đã từ chối yêu cầu trả hàng. Đơn quay về trạng thái {(rejectedTarget == OrderStatus.Completed ? "Hoàn tất" : "Đã giao")}.");
                }

                ret.Status = "Approved";
                ret.AdminNote = request.AdminNote?.Trim();
                ret.ResolvedAt = now;

                var item = order.Items.First(i => i.ProductId == ret.ProductId);
                var refundAmount = item.UnitPrice * ret.Quantity;
                // Trả toàn bộ = sau khi duyệt yêu cầu này, mọi dòng của đơn đều đã trả đủ số lượng.
                var approvedQty = await _db.ReturnRequests
                    .Where(r => r.OrderId == order.Id && r.Status == "Approved")
                    .GroupBy(r => r.ProductId)
                    .Select(g => new { ProductId = g.Key, Qty = g.Sum(r => r.Quantity) })
                    .ToDictionaryAsync(x => x.ProductId, x => x.Qty, ct);
                var isFullReturn = order.Items.All(i =>
                    (approvedQty.GetValueOrDefault(i.ProductId) + (i.ProductId == ret.ProductId ? ret.Quantity : 0)) >= i.Quantity);

                // Hoàn kho cho sản phẩm đạt điều kiện bán lại.
                var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == ret.ProductId, ct);
                if (product != null) product.Stock += ret.Quantity;

                // Trừ điểm đã cộng tương ứng với phần trả (tỉ lệ theo tiền hàng trả / tiền hàng đơn).
                if (order.PointsEarned > 0 && order.UserId.HasValue)
                {
                    var goodsTotal = order.SubTotal - order.DiscountAmount - order.PointsDiscount;
                    var revoke = goodsTotal > 0
                        ? (int)Math.Floor(order.PointsEarned * (refundAmount / goodsTotal))
                        : 0;
                    await MembershipService.RevokeEarnedPointsAsync(_db, order.UserId.Value, order.Id, revoke, ct);
                }
                // Hoàn điểm đã dùng + nhả lượt voucher nếu trả toàn bộ.
                if (isFullReturn && order.UserId.HasValue)
                {
                    await MembershipService.ReleaseOrderBenefitsAsync(_db, order, ct);
                }

                _db.RefundRecords.Add(new RefundRecord
                {
                    Id = Guid.NewGuid(), ReturnRequestId = ret.Id, OrderId = order.Id,
                    Amount = refundAmount, Status = "PendingRefund", CreatedAt = now
                });
                var resolvedStatus = isFullReturn
                    ? OrderStatus.Cancelled
                    : (order.CompletedAt.HasValue ? OrderStatus.Completed : OrderStatus.Delivered);
                order.Status = resolvedStatus;
                _db.OrderStatusHistories.Add(new OrderStatusHistory
                {
                    Id = Guid.NewGuid(), OrderId = order.Id, Status = resolvedStatus,
                    PreviousStatus = OrderStatus.ReturnRequested, ChangedByUserId = request.AdminId,
                    Note = $"Admin duyệt trả hàng ({ret.ProductName} × {ret.Quantity}). Hoàn tiền {refundAmount:N0}đ — trạng thái: Chờ hoàn tiền.",
                    Timestamp = now
                });
                await _db.SaveChangesAsync(ct);

                // Cập nhật lại chi tiêu tích lũy 12 tháng & hạng hội viên sau khi trừ giá trị hoàn trả.
                if (order.UserId.HasValue)
                {
                    var customer = await _db.Users.FirstOrDefaultAsync(u => u.Id == order.UserId.Value, ct);
                    if (customer != null)
                    {
                        await MembershipService.SyncUserTierAsync(_db, customer, ct, allowDowngrade: true);
                        await _db.SaveChangesAsync(ct);
                    }
                }
                await tx.CommitAsync(ct);
                return ApiResponse<string>.Ok($"Đã duyệt trả hàng. Số tiền hoàn {refundAmount:N0}đ đang ở trạng thái Chờ hoàn tiền (admin hoàn ngoài hệ thống rồi nhập mã giao dịch).");
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync(ct);
                return ApiResponse<string>.Fail("Không thể xử lý yêu cầu trả hàng: " + ex.Message);
            }
        });
    }
}
