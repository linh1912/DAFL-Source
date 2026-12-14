using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

/// <summary>Tắt khẩn cấp (→ Disabled, ghi lý do). Đơn đã áp thành công trước đó vẫn giữ nguyên giảm giá (§7.2).</summary>
public record DisablePromotionCommand(Guid Id, string Reason) : IRequest<ApiResponse<string>>;

public class DisablePromotionCommandValidator : AbstractValidator<DisablePromotionCommand>
{
    public DisablePromotionCommandValidator()
    {
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500).WithMessage("Vui lòng nhập lý do tắt khuyến mãi.");
    }
}

public class DisablePromotionCommandHandler : IRequestHandler<DisablePromotionCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DisablePromotionCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DisablePromotionCommand request, CancellationToken ct)
    {
        var voucher = await _db.Vouchers.FirstOrDefaultAsync(v => v.Id == request.Id, ct);
        if (voucher == null) return ApiResponse<string>.Fail("Không tìm thấy khuyến mãi.");
        voucher.Status = "Disabled";
        voucher.IsActive = false;
        voucher.DisabledReason = request.Reason.Trim();
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã tắt khuyến mãi khẩn cấp.");
    }
}
