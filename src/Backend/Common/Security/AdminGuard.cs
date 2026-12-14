using DAFL.Backend.Features.Admin.Rbac;
using DAFL.Backend.Infrastructure.Auth;
using DAFL.Backend.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Common.Security;

/// <summary>
/// Bảo vệ vùng /api/admin/* (tài liệu §1.2–1.3): mọi endpoint admin đều kiểm tra ở Backend,
/// không chỉ ẩn menu ở Frontend. Chỉ Role = SuperAdmin (giá trị cũ "Admin" được chấp nhận
/// trong thời gian chuyển đổi vì DbInitializer tự migrate về SuperAdmin khi khởi động) hoặc AdminStaff.
/// Đồng thời kiểm tra TokenVersion (JWT cũ sau khi đổi mật khẩu → 401) và IsLocked.
/// </summary>
public static class AdminGuard
{
    public static async Task<(User? Admin, IResult? Error)> RequireSuperAdminAsync(
        HttpContext http, AppDbContext db, CancellationToken ct = default)
    {
        var userId = http.GetCurrentUserId();
        if (!userId.HasValue)
            return (null, Results.Json(
                new { success = false, message = "Bạn cần đăng nhập để truy cập khu vực quản trị." },
                statusCode: StatusCodes.Status401Unauthorized));

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value, ct);
        if (user == null)
            return (null, Results.Json(
                new { success = false, message = "Không tìm thấy tài khoản." },
                statusCode: StatusCodes.Status401Unauthorized));

        // JWT cũ (cấp trước khi đổi mật khẩu) bị vô hiệu: claim tv != User.TokenVersion
        var jwt = http.RequestServices.GetRequiredService<IJwtService>();
        var rawToken = http.Request.Headers.Authorization.ToString();
        if (rawToken.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            var tokenVersion = jwt.GetTokenVersion(rawToken["Bearer ".Length..].Trim());
            if (tokenVersion.HasValue && tokenVersion.Value != user.TokenVersion)
                return (null, Results.Json(
                    new { success = false, message = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." },
                    statusCode: StatusCodes.Status401Unauthorized));
        }

        if (user.IsLocked)
            return (null, Results.Json(
                new { success = false, message = "Tài khoản đã bị khóa." },
                statusCode: StatusCodes.Status403Forbidden));

        if (user.Role != "SuperAdmin" && user.Role != "Admin" && user.Role != "AdminStaff")
            return (null, Results.Json(
                new { success = false, message = "Bạn không có quyền truy cập khu vực quản trị." },
                statusCode: StatusCodes.Status403Forbidden));

        if (user.Role == "AdminStaff")
        {
            if (!user.AdminRoleId.HasValue)
                return (null, Results.Json(
                    new { success = false, message = "Tài khoản quản trị chưa được gán vai trò." },
                    statusCode: StatusCodes.Status403Forbidden));
            var assignedRole = await db.AdminRoles.AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id == user.AdminRoleId.Value, ct);
            if (assignedRole == null || !assignedRole.IsActive)
                return (null, Results.Json(
                    new { success = false, message = "Vai trò quản trị của tài khoản đang ngừng hoạt động." },
                    statusCode: StatusCodes.Status403Forbidden));
        }

        return (user, null);
    }

    public static Task<(User? Admin, IResult? Error)> RequirePermissionAsync(
        HttpContext http, AppDbContext db, string moduleKey, string action, CancellationToken ct = default)
        => RequireAnyPermissionAsync(http, db, ct, (moduleKey, action));

    public static async Task<(User? Admin, IResult? Error)> RequireAnyPermissionAsync(
        HttpContext http, AppDbContext db, params (string ModuleKey, string Action)[] requiredAny)
        => await RequireAnyPermissionAsync(http, db, CancellationToken.None, requiredAny);

    public static async Task<(User? Admin, IResult? Error)> RequireAnyPermissionAsync(
        HttpContext http, AppDbContext db, CancellationToken ct, params (string ModuleKey, string Action)[] requiredAny)
    {
        var (admin, error) = await RequireSuperAdminAsync(http, db, ct);
        if (error != null || admin == null) return (admin, error);
        if (admin.Role is "SuperAdmin" or "Admin") return (admin, null);

        var assignedRole = await db.AdminRoles.AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == admin.AdminRoleId!.Value, ct);
        if (assignedRole == null || !assignedRole.IsActive)
            return (null, Results.Json(
                new { success = false, message = "Vai trò quản trị của tài khoản đang ngừng hoạt động." },
                statusCode: StatusCodes.Status403Forbidden));

        var perms = AdminRbacCatalog.Parse(assignedRole.PermissionsJson);
        var allowed = requiredAny.Any(req =>
            perms.TryGetValue(req.ModuleKey, out var actions)
            && actions.Count > 0
            && (string.Equals(req.Action, "view", StringComparison.OrdinalIgnoreCase)
                || actions.Contains(req.Action, StringComparer.OrdinalIgnoreCase)));

        if (!allowed)
        {
            var label = requiredAny.Length > 0 ? $"{requiredAny[0].ModuleKey}:{requiredAny[0].Action}" : "admin";
            return (null, Results.Json(
                new { success = false, message = $"Bạn không có quyền thực hiện thao tác ({label})." },
                statusCode: StatusCodes.Status403Forbidden));
        }

        return (admin, null);
    }
}
