using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Products;

public record ListAdminProductsQuery(string? Search, Guid? CategoryId, bool? IsActive, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<AdminProductDto>>>;

public class ListAdminProductsQueryHandler : IRequestHandler<ListAdminProductsQuery, ApiResponse<List<AdminProductDto>>>
{
    private readonly AppDbContext _db;
    public ListAdminProductsQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminProductDto>>> Handle(ListAdminProductsQuery request, CancellationToken ct)
    {
        var query = _db.Products.AsNoTracking().Include(p => p.Category).Where(p => !p.IsDeleted).AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(s) || p.Slug.ToLower().Contains(s));
        }
        if (request.CategoryId.HasValue)
            query = query.Where(p => p.CategoryId == request.CategoryId.Value);
        if (request.IsActive.HasValue)
            query = query.Where(p => p.IsActive == request.IsActive.Value);

        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var products = await query
            .OrderByDescending(p => p.CreatedAt)
            .ThenBy(p => p.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var dtos = products.Select(p => CreateProductCommandHandler.ToDto(p, p.Category?.Name ?? string.Empty)).ToList();
        return ApiResponse<List<AdminProductDto>>.Ok(dtos);
    }
}
