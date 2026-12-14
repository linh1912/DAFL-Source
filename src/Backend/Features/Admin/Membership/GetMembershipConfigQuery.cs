using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using MediatR;

namespace DAFL.Backend.Features.Admin.Membership;

public record GetMembershipConfigQuery : IRequest<ApiResponse<List<MembershipConfigDto>>>;

public class GetMembershipConfigQueryHandler : IRequestHandler<GetMembershipConfigQuery, ApiResponse<List<MembershipConfigDto>>>
{
    private readonly AppDbContext _db;
    public GetMembershipConfigQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<MembershipConfigDto>>> Handle(GetMembershipConfigQuery request, CancellationToken ct)
    {
        var configs = await MembershipService.GetConfigsAsync(_db, ct);
        return ApiResponse<List<MembershipConfigDto>>.Ok(configs
            .Select(c => new MembershipConfigDto(c.Tier, c.MinSpent, c.SpendPerPoint, c.MaxPointsPercent, c.FreeShipThreshold)).ToList());
    }
}
