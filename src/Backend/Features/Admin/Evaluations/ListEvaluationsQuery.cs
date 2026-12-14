using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Evaluations;

public record ListEvaluationsQuery(Guid? ProductId, int? Rating, string? Search, int Page = 1, int PageSize = 10)
    : IRequest<ApiResponse<List<AdminEvaluationDto>>>;

public class ListEvaluationsQueryHandler : IRequestHandler<ListEvaluationsQuery, ApiResponse<List<AdminEvaluationDto>>>
{
    private readonly AppDbContext _db;
    public ListEvaluationsQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminEvaluationDto>>> Handle(ListEvaluationsQuery request, CancellationToken ct)
    {
        var query = _db.Evaluations.AsNoTracking().AsQueryable();
        if (request.ProductId.HasValue)
            query = query.Where(e => e.ProductId == request.ProductId.Value);
        if (request.Rating.HasValue)
            query = query.Where(e => e.Rating == request.Rating.Value);
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLower();
            query = query.Where(e => (e.Product != null && e.Product.Name.ToLower().Contains(s))
                || e.UserName.ToLower().Contains(s)
                || e.Comment.ToLower().Contains(s));
        }
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var evaluations = await query.OrderByDescending(e => e.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(e => new AdminEvaluationDto(e.Id, e.ProductId,
                e.Product == null ? string.Empty : e.Product.Name,
                e.UserId, e.UserName, e.Rating, e.Comment, e.CreatedAt,
                e.IsHidden, e.AdminReply, e.AdminRepliedAt, e.OrderId))
            .ToListAsync(ct);
        return ApiResponse<List<AdminEvaluationDto>>.Ok(evaluations);
    }
}
