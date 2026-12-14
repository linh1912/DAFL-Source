using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

/// <summary>
/// Xóa khuyến mãi: chỉ cho phép xóa cứng khi chưa từng phát sinh đơn hàng nào áp dụng.
/// Nếu đã có đơn sử dụng (UsedCount > 0 hoặc có trong PromotionUsages/Orders) → từ chối để bảo toàn đối soát, dùng Tắt khẩn cấp thay thế.
/// </summary>
public record DeletePromotionCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class DeletePromotionCommandHandler : IRequestHandler<DeletePromotionCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DeletePromotionCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DeletePromotionCommand request, CancellationToken ct)
    {
        var voucher = await _db.Vouchers.FirstOrDefaultAsync(v => v.Id == request.Id, ct);
        if (voucher == null) return ApiResponse<string>.Fail("Không tìm thấy khuyến mãi.");
        var hasUsage = voucher.UsedCount > 0
            || await _db.PromotionUsages.AnyAsync(u => u.VoucherId == voucher.Id, ct)
            || await _db.Orders.AnyAsync(o => o.VoucherCode == voucher.Code || o.FreeShipVoucherCode == voucher.Code, ct);
        if (hasUsage)
            return ApiResponse<string>.Fail("Khuyến mãi đã phát sinh đơn hàng áp dụng nên không thể xóa. Vui lòng sử dụng chức năng Tắt / Ngừng hoạt động để bảo toàn dữ liệu đối soát.");
        _db.Vouchers.Remove(voucher);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã xóa khuyến mãi.");
    }
}
