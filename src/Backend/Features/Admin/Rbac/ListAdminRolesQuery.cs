using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

public record ListAdminRolesQuery : IRequest<ApiResponse<AdminRolesOverviewDto>>;

public class ListAdminRolesQueryHandler : IRequestHandler<ListAdminRolesQuery, ApiResponse<AdminRolesOverviewDto>>
{
    private readonly AppDbContext _db;
    public ListAdminRolesQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminRolesOverviewDto>> Handle(ListAdminRolesQuery request, CancellationToken ct)
    {
        var roles = await _db.AdminRoles.AsNoTracking()
            .OrderByDescending(r => r.IsSystem)
            .ThenBy(r => r.Name)
            .ToListAsync(ct);

        var counts = await _db.Users.AsNoTracking()
            .Where(u => u.AdminRoleId != null && (u.Role == "SuperAdmin" || u.Role == "Admin" || u.Role == "AdminStaff"))
            .GroupBy(u => u.AdminRoleId!.Value)
            .Select(g => new { RoleId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.RoleId, x => x.Count, ct);

        var dtos = roles.Select(r => new AdminRoleDto(
            r.Id, r.Code, r.Name, r.Description, r.IsActive, r.IsSystem,
            AdminRbacCatalog.Parse(r.PermissionsJson),
            counts.GetValueOrDefault(r.Id), r.CreatedAt, r.UpdatedAt)).ToList();

        return ApiResponse<AdminRolesOverviewDto>.Ok(new AdminRolesOverviewDto(AdminRbacCatalog.Groups, dtos));
    }
}
