using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

public record ListPromotionUsageQuery(Guid VoucherId, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<PromotionUsageDto>>>;

public class ListPromotionUsageQueryHandler : IRequestHandler<ListPromotionUsageQuery, ApiResponse<List<PromotionUsageDto>>>
{
    private readonly AppDbContext _db;
    public ListPromotionUsageQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<PromotionUsageDto>>> Handle(ListPromotionUsageQuery request, CancellationToken ct)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var usages = await _db.PromotionUsages.AsNoTracking()
            .Include(u => u.User).Include(u => u.Order)
            .Where(u => u.VoucherId == request.VoucherId)
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(u => new PromotionUsageDto(u.Id, u.UserId, u.User != null ? u.User.Email : string.Empty,
                u.OrderId, u.Order != null ? u.Order.OrderDisplayCode : null, u.DiscountAmount, u.CreatedAt))
            .ToListAsync(ct);
        return ApiResponse<List<PromotionUsageDto>>.Ok(usages);
    }
}
