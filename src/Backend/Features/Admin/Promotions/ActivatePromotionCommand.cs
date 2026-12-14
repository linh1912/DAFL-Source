using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

/// <summary>Kích hoạt (Draft → Active). Chỉ sửa được khi còn Draft (§7.2).</summary>
public record ActivatePromotionCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class ActivatePromotionCommandHandler : IRequestHandler<ActivatePromotionCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public ActivatePromotionCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(ActivatePromotionCommand request, CancellationToken ct)
    {
        var voucher = await _db.Vouchers.FirstOrDefaultAsync(v => v.Id == request.Id, ct);
        if (voucher == null) return ApiResponse<string>.Fail("Không tìm thấy khuyến mãi.");
        if (voucher.Status == "Active") return ApiResponse<string>.Fail("Khuyến mãi đang chạy.");
        if (voucher.Status == "Expired") return ApiResponse<string>.Fail("Khuyến mãi đã hết hạn, không kích hoạt lại được.");
        if (voucher.ExpiryDate.HasValue && voucher.ExpiryDate.Value <= DateTime.UtcNow)
            return ApiResponse<string>.Fail("Khuyến mãi đã quá ngày kết thúc.");
        voucher.Status = "Active";
        voucher.IsActive = true;
        voucher.DisabledReason = null;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã kích hoạt khuyến mãi.");
    }
}
