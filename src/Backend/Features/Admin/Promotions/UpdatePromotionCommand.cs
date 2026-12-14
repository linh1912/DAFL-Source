using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

/// <summary>
/// Sửa khuyến mãi: Draft sửa toàn bộ (mô tả/giá trị/hạn/lượt/đơn tối thiểu/trần giảm);
/// đã Active chỉ được tăng tổng lượt và kéo dài ngày kết thúc (§7.2).
/// Các trường khác gửi lên ở trạng thái Active sẽ bị bỏ qua (trả kèm ghi chú trong message).
/// </summary>
public record UpdatePromotionCommand(
    Guid Id, int? MaxUses, DateTime? ExpiryDate,
    string? Description, decimal? MinOrderAmount, decimal? MaxDiscountAmount,
    decimal? DiscountValue = null)
    : IRequest<ApiResponse<AdminPromotionDto>>;

public class UpdatePromotionCommandValidator : AbstractValidator<UpdatePromotionCommand>
{
    public UpdatePromotionCommandValidator()
    {
        RuleFor(x => x.MaxUses).GreaterThan(0).When(x => x.MaxUses.HasValue).WithMessage("Tổng lượt phải lớn hơn 0.");
        RuleFor(x => x.MinOrderAmount).GreaterThanOrEqualTo(0).When(x => x.MinOrderAmount.HasValue).WithMessage("Đơn tối thiểu không được âm.");
        RuleFor(x => x.MaxDiscountAmount).GreaterThanOrEqualTo(0).When(x => x.MaxDiscountAmount.HasValue).WithMessage("Trần giảm không được âm.");
        RuleFor(x => x.DiscountValue).GreaterThan(0).When(x => x.DiscountValue.HasValue).WithMessage("Giá trị giảm phải lớn hơn 0.");
    }
}

public class UpdatePromotionCommandHandler : IRequestHandler<UpdatePromotionCommand, ApiResponse<AdminPromotionDto>>
{
    private readonly AppDbContext _db;
    public UpdatePromotionCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminPromotionDto>> Handle(UpdatePromotionCommand request, CancellationToken ct)
    {
        var voucher = await _db.Vouchers.FirstOrDefaultAsync(v => v.Id == request.Id, ct);
        if (voucher == null) return ApiResponse<AdminPromotionDto>.Fail("Không tìm thấy khuyến mãi.");
        if (voucher.Status == "Expired") return ApiResponse<AdminPromotionDto>.Fail("Khuyến mãi đã hết hạn, không sửa được.");

        var note = string.Empty;
        if (voucher.Status == "Draft")
        {
            if (request.Description != null) voucher.Description = request.Description;
            if (request.MinOrderAmount.HasValue) voucher.MinOrderAmount = request.MinOrderAmount.Value;
            if (request.MaxDiscountAmount.HasValue) voucher.MaxDiscountAmount = request.MaxDiscountAmount.Value;
            if (request.ExpiryDate.HasValue) voucher.ExpiryDate = request.ExpiryDate;
            if (request.MaxUses.HasValue) voucher.MaxUses = request.MaxUses;
            if (request.DiscountValue.HasValue)
            {
                if (voucher.DiscountType == "Percentage" && request.DiscountValue.Value > 100)
                    return ApiResponse<AdminPromotionDto>.Fail("Giảm theo % phải từ 1 đến 100.");
                voucher.DiscountValue = request.DiscountValue.Value;
            }
        }
        else
        {
            // Active: chỉ tăng tổng lượt + kéo dài ngày kết thúc; giảm lượt hoặc rút ngắn ngày → từ chối.
            if (request.MaxUses.HasValue)
            {
                if (voucher.MaxUses.HasValue && request.MaxUses.Value < voucher.MaxUses.Value)
                    return ApiResponse<AdminPromotionDto>.Fail("Khuyến mãi đang chạy chỉ được tăng tổng lượt, không được giảm.");
                voucher.MaxUses = request.MaxUses;
            }
            if (request.ExpiryDate.HasValue)
            {
                if (voucher.ExpiryDate.HasValue && request.ExpiryDate.Value < voucher.ExpiryDate.Value)
                    return ApiResponse<AdminPromotionDto>.Fail("Khuyến mãi đang chạy chỉ được kéo dài ngày kết thúc, không được rút ngắn.");
                voucher.ExpiryDate = request.ExpiryDate;
            }
            note = " (Khuyến mãi đang chạy: chỉ áp dụng thay đổi tổng lượt / ngày kết thúc.)";
        }
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminPromotionDto>.Ok(CreatePromotionCommandHandler.ToDto(voucher), "Đã cập nhật khuyến mãi." + note);
    }
}
