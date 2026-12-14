using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

public record CreatePromotionCommand(
    string Code, string Description, string DiscountType, decimal DiscountValue,
    decimal MinOrderAmount, decimal? MaxDiscountAmount, DateTime? StartDate, DateTime? ExpiryDate,
    int? MaxUses, int? MaxUsesPerUser, string? MinTier, string ScopeType, Guid? ScopeCategoryId,
    string? ScopeProductIds) : IRequest<ApiResponse<AdminPromotionDto>>;

public class CreatePromotionCommandValidator : AbstractValidator<CreatePromotionCommand>
{
    public CreatePromotionCommandValidator()
    {
        RuleFor(x => x.Code).NotEmpty().WithMessage("Mã khuyến mãi không được để trống.")
            .Matches("^[A-Za-z0-9_-]{3,50}$").WithMessage("Mã chỉ gồm chữ, số, gạch ngang/gạch dưới, từ 3 đến 50 ký tự.");
        RuleFor(x => x.Description).MaximumLength(500).WithMessage("Mô tả tối đa 500 ký tự.");
        RuleFor(x => x.DiscountType).Must(t => t is "Percentage" or "Fixed" or "FreeShip")
            .WithMessage("Loại khuyến mãi phải là Percentage, Fixed hoặc FreeShip.");
        RuleFor(x => x.DiscountValue).GreaterThan(0).WithMessage("Giá trị giảm phải lớn hơn 0.")
            .LessThanOrEqualTo(100).When(x => x.DiscountType == "Percentage")
            .WithMessage("Giảm theo % phải từ 1 đến 100.");
        RuleFor(x => x.MinOrderAmount).GreaterThanOrEqualTo(0).WithMessage("Đơn tối thiểu không được âm.");
        RuleFor(x => x.MaxDiscountAmount).GreaterThanOrEqualTo(0).When(x => x.MaxDiscountAmount.HasValue)
            .WithMessage("Trần giảm không được âm.");
        RuleFor(x => x.ExpiryDate).GreaterThan(x => x.StartDate).When(x => x.ExpiryDate.HasValue && x.StartDate.HasValue)
            .WithMessage("Ngày kết thúc phải sau ngày bắt đầu.");
        RuleFor(x => x.ExpiryDate).GreaterThan(DateTime.UtcNow).When(x => x.ExpiryDate.HasValue && !x.StartDate.HasValue)
            .WithMessage("Ngày kết thúc phải ở tương lai.");
        RuleFor(x => x.MaxUses).GreaterThan(0).When(x => x.MaxUses.HasValue).WithMessage("Tổng lượt phải lớn hơn 0.");
        RuleFor(x => x.MaxUsesPerUser).GreaterThan(0).When(x => x.MaxUsesPerUser.HasValue).WithMessage("Lượt/người phải lớn hơn 0.");
        RuleFor(x => x.MinTier).Must(t => t == null || MembershipService.TiersInOrder.Contains(t))
            .WithMessage("Hạng tối thiểu không hợp lệ (Member/Silver/Gold/Diamond).");
        RuleFor(x => x.ScopeType).Must(t => t is "All" or "Category" or "Product")
            .WithMessage("Phạm vi phải là All, Category hoặc Product.");
        RuleFor(x => x.ScopeCategoryId).NotEmpty().When(x => x.ScopeType == "Category")
            .WithMessage("Voucher theo danh mục phải chọn danh mục.");
        RuleFor(x => x.ScopeProductIds).NotEmpty().When(x => x.ScopeType == "Product")
            .WithMessage("Voucher theo sản phẩm phải chọn ít nhất 1 sản phẩm.");
    }
}

public class CreatePromotionCommandHandler : IRequestHandler<CreatePromotionCommand, ApiResponse<AdminPromotionDto>>
{
    private readonly AppDbContext _db;
    public CreatePromotionCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminPromotionDto>> Handle(CreatePromotionCommand request, CancellationToken ct)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.Vouchers.AnyAsync(v => v.Code == code, ct))
            return ApiResponse<AdminPromotionDto>.Fail("Mã khuyến mãi đã tồn tại (không phân biệt hoa thường).");
        if (request.ScopeType == "Category" && request.ScopeCategoryId.HasValue
            && !await _db.Categories.AnyAsync(c => c.Id == request.ScopeCategoryId.Value, ct))
            return ApiResponse<AdminPromotionDto>.Fail("Danh mục áp dụng không tồn tại.");

        // Admin tạo ở trạng thái Draft (§7.2): chưa chạy cho tới khi bấm Kích hoạt.
        var voucher = new Voucher
        {
            Id = Guid.NewGuid(), Code = code, Description = request.Description?.Trim() ?? string.Empty,
            DiscountType = request.DiscountType, DiscountValue = request.DiscountValue,
            MinOrderAmount = request.MinOrderAmount, MaxDiscountAmount = request.MaxDiscountAmount,
            StartDate = request.StartDate, ExpiryDate = request.ExpiryDate,
            MaxUses = request.MaxUses, UsedCount = 0,
            MaxUsesPerUser = request.MaxUsesPerUser ?? 1,
            MinTier = string.IsNullOrWhiteSpace(request.MinTier) ? null : request.MinTier,
            ScopeType = request.ScopeType, ScopeCategoryId = request.ScopeCategoryId,
            ScopeProductIds = request.ScopeProductIds,
            Status = "Draft", IsActive = false, CreatedAt = DateTime.UtcNow
        };
        _db.Vouchers.Add(voucher);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminPromotionDto>.Ok(ToDto(voucher), "Đã tạo khuyến mãi ở trạng thái Nháp. Bấm Kích hoạt để chạy.");
    }

    public static AdminPromotionDto ToDto(Voucher v) => new(
        v.Id, v.Code, v.Description, v.DiscountType, v.DiscountValue, v.MinOrderAmount,
        v.MaxDiscountAmount, v.StartDate, v.ExpiryDate, v.MaxUses, v.UsedCount, v.MaxUsesPerUser,
        v.MinTier, v.ScopeType, v.Status, v.IsActive, v.DisabledReason, v.OwnerUserId, v.CreatedAt);
}
