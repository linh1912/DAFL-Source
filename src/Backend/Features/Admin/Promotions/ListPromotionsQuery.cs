using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Promotions;

public record ListPromotionsQuery(string? Status, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<AdminPromotionDto>>>;

public class ListPromotionsQueryHandler : IRequestHandler<ListPromotionsQuery, ApiResponse<List<AdminPromotionDto>>>
{
    private readonly AppDbContext _db;
    public ListPromotionsQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminPromotionDto>>> Handle(ListPromotionsQuery request, CancellationToken ct)
    {
        var query = _db.Vouchers.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Status)) query = query.Where(v => v.Status == request.Status.Trim());
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var list = await query.OrderByDescending(v => v.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return ApiResponse<List<AdminPromotionDto>>.Ok(list.Select(CreatePromotionCommandHandler.ToDto).ToList());
    }
}
