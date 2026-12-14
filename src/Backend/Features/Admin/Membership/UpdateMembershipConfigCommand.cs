using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Membership;

public record UpdateMembershipConfigCommand(List<MembershipConfigDto> Tiers) : IRequest<ApiResponse<List<MembershipConfigDto>>>;

public class UpdateMembershipConfigCommandValidator : AbstractValidator<UpdateMembershipConfigCommand>
{
    public UpdateMembershipConfigCommandValidator()
    {
        RuleFor(x => x.Tiers).NotEmpty().WithMessage("Cần cấu hình ít nhất 1 hạng.")
            .Must(t => t.Any(c => c.Tier == "Member")).WithMessage("Phải có hạng Member (mốc 0đ).");
        RuleForEach(x => x.Tiers).ChildRules(t =>
        {
            t.RuleFor(c => c.Tier).Must(v => MembershipService.TiersInOrder.Contains(v)).WithMessage("Hạng không hợp lệ.");
            t.RuleFor(c => c.MinSpent).GreaterThanOrEqualTo(0).WithMessage("Ngưỡng chi tiêu không được âm.");
            t.RuleFor(c => c.SpendPerPoint).GreaterThan(0).WithMessage("Mức tích điểm phải lớn hơn 0.");
            t.RuleFor(c => c.MaxPointsPercent).InclusiveBetween(0, 100).WithMessage("Trần dùng điểm phải từ 0 đến 100%.");
            t.RuleFor(c => c.FreeShipThreshold).GreaterThanOrEqualTo(0).When(c => c.FreeShipThreshold.HasValue).WithMessage("Ngưỡng freeship không được âm.");
        });
        RuleFor(x => x.Tiers).Must(tiers =>
            {
                var ordered = tiers.OrderBy(t => t.MinSpent).Select(t => t.Tier).ToList();
                var expected = MembershipService.TiersInOrder.Where(t => tiers.Any(x => x.Tier == t)).ToList();
                return ordered.SequenceEqual(expected);
            }).WithMessage("Ngưỡng chi tiêu phải tăng dần theo thứ tự Member → Silver → Gold → Diamond.");
    }
}

public class UpdateMembershipConfigCommandHandler : IRequestHandler<UpdateMembershipConfigCommand, ApiResponse<List<MembershipConfigDto>>>
{
    private readonly AppDbContext _db;
    public UpdateMembershipConfigCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<MembershipConfigDto>>> Handle(UpdateMembershipConfigCommand request, CancellationToken ct)
    {
        foreach (var dto in request.Tiers)
        {
            var existing = await _db.MembershipTierConfigs.FirstOrDefaultAsync(c => c.Tier == dto.Tier, ct);
            if (existing == null)
            {
                _db.MembershipTierConfigs.Add(new MembershipTierConfig
                {
                    Id = Guid.NewGuid(), Tier = dto.Tier, MinSpent = dto.MinSpent,
                    SpendPerPoint = dto.SpendPerPoint, MaxPointsPercent = dto.MaxPointsPercent,
                    FreeShipThreshold = dto.FreeShipThreshold,
                    SortOrder = Array.IndexOf(MembershipService.TiersInOrder, dto.Tier)
                });
            }
            else
            {
                existing.MinSpent = dto.MinSpent;
                existing.SpendPerPoint = dto.SpendPerPoint;
                existing.MaxPointsPercent = dto.MaxPointsPercent;
                existing.FreeShipThreshold = dto.FreeShipThreshold;
            }
        }
        await _db.SaveChangesAsync(ct);
        // Đồng bộ lại hạng hội viên cho tất cả khách hàng theo ngưỡng mới.
        var customers = await _db.Users.Where(u => u.Role == "Customer").ToListAsync(ct);
        foreach (var customer in customers)
        {
            await MembershipService.SyncUserTierAsync(_db, customer, ct, allowDowngrade: true);
        }
        if (customers.Count > 0) await _db.SaveChangesAsync(ct);
        var configs = await MembershipService.GetConfigsAsync(_db, ct);
        return ApiResponse<List<MembershipConfigDto>>.Ok(configs
            .Select(c => new MembershipConfigDto(c.Tier, c.MinSpent, c.SpendPerPoint, c.MaxPointsPercent, c.FreeShipThreshold)).ToList(),
            "Đã cập nhật cấu hình hạng hội viên. Thay đổi áp dụng cho đơn phát sinh sau thời điểm này.");
    }
}
