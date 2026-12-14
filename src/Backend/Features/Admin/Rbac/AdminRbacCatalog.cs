using System.Text.Json;
using DAFL.Backend.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

public static class AdminRbacCatalog
{
    public static readonly string[] AllActions = { "view", "detail", "create", "edit", "delete" };

    public static readonly List<PermissionGroupDto> Groups = new()
    {
        new("system", "Quản trị hệ thống", new()
        {
            new("admin_users", "Quản trị viên", new() { "view", "detail", "create", "edit", "delete" }),
            new("admin_roles", "Vai trò & Phân quyền", new() { "view", "detail", "create", "edit", "delete" }),
            new("audit_logs", "Nhật ký hoạt động", new() { "view" }),
        }),
        new("sales", "Bán hàng", new()
        {
            new("orders", "Đơn hàng", new() { "view", "detail", "edit" }),
            new("returns", "Trả hàng & Hoàn tiền", new() { "view", "detail", "edit" }),
            new("promotions", "Khuyến mãi", new() { "view", "detail", "create", "edit", "delete" }),
        }),
        new("catalog", "Quản lý sản phẩm", new()
        {
            new("products", "Sản phẩm", new() { "view", "detail", "create", "edit", "delete" }),
            new("categories", "Danh mục", new() { "view", "detail", "create", "edit", "delete" }),
            new("reviews", "Đánh giá", new() { "view", "detail", "edit", "delete" }),
        }),
        new("customers", "Quản trị khách hàng", new()
        {
            new("customers", "Khách hàng", new() { "view", "detail", "edit" }),
            new("membership", "Hội viên", new() { "view", "edit" }),
        }),
        new("reports", "Thống kê", new()
        {
            new("dashboard", "Tổng quan & Doanh thu", new() { "view" }),
        })
    };

    private static readonly Dictionary<string, HashSet<string>> AllowedMap = Groups
        .SelectMany(g => g.Modules)
        .ToDictionary(m => m.Key, m => m.Actions.ToHashSet(StringComparer.OrdinalIgnoreCase));

    public static Dictionary<string, List<string>> FullPermissions() =>
        Groups.SelectMany(g => g.Modules)
            .ToDictionary(m => m.Key, m => m.Actions.ToList());

    public static Dictionary<string, List<string>> Normalize(Dictionary<string, List<string>>? input)
    {
        var result = new Dictionary<string, List<string>>();
        if (input == null) return result;
        foreach (var (module, actions) in input)
        {
            if (!AllowedMap.TryGetValue(module, out var allowed)) continue;
            var cleaned = (actions ?? new List<string>())
                .Where(a => allowed.Contains(a))
                .Select(a => a.ToLowerInvariant())
                .Distinct()
                .ToList();
            if (cleaned.Count > 0) result[module] = cleaned;
        }
        return result;
    }

    public static Dictionary<string, List<string>> Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new();
        try
        {
            var raw = JsonSerializer.Deserialize<Dictionary<string, List<string>>>(json);
            return Normalize(raw);
        }
        catch
        {
            return new();
        }
    }

    public static async Task EnsureSeededAsync(AppDbContext db, ILogger logger)
    {
        var superRoleId = Guid.Parse("33333333-3333-3333-3333-333333333333");
        var superRole = await db.AdminRoles.FirstOrDefaultAsync(r => r.Code == "ROLE_SUPERADMIN");
        if (superRole == null)
        {
            superRole = new AdminRole
            {
                Id = superRoleId,
                Code = "ROLE_SUPERADMIN",
                Name = "Quản trị viên hệ thống",
                Description = "Toàn quyền truy cập và vận hành tất cả phân hệ quản trị DAFL Admin.",
                IsActive = true,
                IsSystem = true,
                PermissionsJson = JsonSerializer.Serialize(FullPermissions()),
                CreatedAt = DateTime.UtcNow
            };
            db.AdminRoles.Add(superRole);
            await db.SaveChangesAsync();
            logger.LogInformation("Seeded system role ROLE_SUPERADMIN.");
        }

        var unlinkedAdmins = await db.Users
            .Where(u => (u.Role == "SuperAdmin" || u.Role == "Admin") && u.AdminRoleId == null)
            .ToListAsync();
        if (unlinkedAdmins.Count > 0)
        {
            foreach (var u in unlinkedAdmins)
                u.AdminRoleId = superRole.Id;
            await db.SaveChangesAsync();
            logger.LogInformation("Linked {Count} SuperAdmin user(s) to ROLE_SUPERADMIN.", unlinkedAdmins.Count);
        }
    }
}
