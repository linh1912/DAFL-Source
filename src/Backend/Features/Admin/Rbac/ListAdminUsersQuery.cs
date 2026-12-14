using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

public record ListAdminUsersQuery(string? Search, Guid? AdminRoleId) : IRequest<ApiResponse<List<AdminUserDto>>>;

public class ListAdminUsersQueryHandler : IRequestHandler<ListAdminUsersQuery, ApiResponse<List<AdminUserDto>>>
{
    private readonly AppDbContext _db;
    public ListAdminUsersQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminUserDto>>> Handle(ListAdminUsersQuery request, CancellationToken ct)
    {
        var query = _db.Users.AsNoTracking()
            .Include(u => u.AdminRole)
            .Where(u => u.Role == "SuperAdmin" || u.Role == "Admin" || u.Role == "AdminStaff")
            .AsQueryable();

        if (request.AdminRoleId.HasValue)
            query = query.Where(u => u.AdminRoleId == request.AdminRoleId.Value);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLower();
            query = query.Where(u => u.Email.ToLower().Contains(s)
                || u.FullName.ToLower().Contains(s)
                || (u.PhoneNumber != null && u.PhoneNumber.Contains(s)));
        }

        var list = await query
            .OrderByDescending(u => u.Role == "SuperAdmin")
            .ThenByDescending(u => u.CreatedAt)
            .Select(u => new AdminUserDto(
                u.Id, u.Email, u.FullName, u.PhoneNumber, u.Role,
                u.AdminRoleId, u.AdminRole != null ? u.AdminRole.Code : null,
                u.AdminRole != null ? u.AdminRole.Name : null,
                u.IsLocked, u.CreatedAt, u.LastLoginAt))
            .ToListAsync(ct);

        return ApiResponse<List<AdminUserDto>>.Ok(list);
    }
}
