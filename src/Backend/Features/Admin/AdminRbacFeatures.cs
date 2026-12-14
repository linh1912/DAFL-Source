using System.Text.Json;
using System.Text.RegularExpressions;
using DAFL.Backend.Common;
using DAFL.Backend.Features.Auth;
using DAFL.Backend.Infrastructure.Auth;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin;

// ---------- Vai trò & Phân quyền quản trị (RBAC thật lưu PostgreSQL AdminRoles + Users.AdminRoleId) ----------

public record PermissionModuleDto(string Key, string Label, List<string> Actions);
public record PermissionGroupDto(string Key, string Label, List<PermissionModuleDto> Modules);

public record AdminRoleDto(
    Guid Id,
    string Code,
    string Name,
    string? Description,
    bool IsActive,
    bool IsSystem,
    Dictionary<string, List<string>> Permissions,
    int AdminCount,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public record AdminRolesOverviewDto(
    List<PermissionGroupDto> Catalog,
    List<AdminRoleDto> Roles);

public record AdminUserDto(
    Guid Id,
    string Email,
    string FullName,
    string? PhoneNumber,
    string Role,
    Guid? AdminRoleId,
    string? AdminRoleCode,
    string? AdminRoleName,
    bool IsLocked,
    DateTime CreatedAt,
    DateTime? LastLoginAt);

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
            new("reviews", "Đánh giá", new() { "view", "detail", "delete" }),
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

public record CreateAdminRoleCommand(
    string Code,
    string Name,
    string? Description,
    bool IsActive,
    Dictionary<string, List<string>>? Permissions) : IRequest<ApiResponse<AdminRoleDto>>;

public class CreateAdminRoleCommandValidator : AbstractValidator<CreateAdminRoleCommand>
{
    public CreateAdminRoleCommandValidator()
    {
        RuleFor(x => x.Code).NotEmpty().WithMessage("ID vai trò không được để trống.")
            .Matches("^[A-Za-z0-9_-]{2,50}$").WithMessage("ID vai trò chỉ gồm chữ, số, gạch ngang/gạch dưới (2–50 ký tự).");
        RuleFor(x => x.Name).NotEmpty().WithMessage("Tên vai trò không được để trống.")
            .Length(2, 120).WithMessage("Tên vai trò phải có từ 2 đến 120 ký tự.");
        RuleFor(x => x.Description).MaximumLength(500).WithMessage("Mô tả tối đa 500 ký tự.");
    }
}

public class CreateAdminRoleCommandHandler : IRequestHandler<CreateAdminRoleCommand, ApiResponse<AdminRoleDto>>
{
    private readonly AppDbContext _db;
    public CreateAdminRoleCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminRoleDto>> Handle(CreateAdminRoleCommand request, CancellationToken ct)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await _db.AdminRoles.AnyAsync(r => r.Code.ToUpper() == code, ct))
            return ApiResponse<AdminRoleDto>.Fail("ID vai trò đã tồn tại.");

        var normalizedPerms = AdminRbacCatalog.Normalize(request.Permissions);
        var role = new AdminRole
        {
            Id = Guid.NewGuid(),
            Code = code,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            IsActive = request.IsActive,
            IsSystem = false,
            PermissionsJson = JsonSerializer.Serialize(normalizedPerms),
            CreatedAt = DateTime.UtcNow
        };
        _db.AdminRoles.Add(role);
        await _db.SaveChangesAsync(ct);

        return ApiResponse<AdminRoleDto>.Ok(new AdminRoleDto(
            role.Id, role.Code, role.Name, role.Description, role.IsActive, role.IsSystem,
            normalizedPerms, 0, role.CreatedAt, role.UpdatedAt), "Tạo vai trò phân quyền thành công.");
    }
}

public record UpdateAdminRoleCommand(
    Guid Id,
    string Name,
    string? Description,
    bool IsActive,
    Dictionary<string, List<string>>? Permissions) : IRequest<ApiResponse<AdminRoleDto>>;

public class UpdateAdminRoleCommandValidator : AbstractValidator<UpdateAdminRoleCommand>
{
    public UpdateAdminRoleCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage("Tên vai trò không được để trống.")
            .Length(2, 120).WithMessage("Tên vai trò phải có từ 2 đến 120 ký tự.");
        RuleFor(x => x.Description).MaximumLength(500).WithMessage("Mô tả tối đa 500 ký tự.");
    }
}

public class UpdateAdminRoleCommandHandler : IRequestHandler<UpdateAdminRoleCommand, ApiResponse<AdminRoleDto>>
{
    private readonly AppDbContext _db;
    public UpdateAdminRoleCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminRoleDto>> Handle(UpdateAdminRoleCommand request, CancellationToken ct)
    {
        var role = await _db.AdminRoles.FirstOrDefaultAsync(r => r.Id == request.Id, ct);
        if (role == null) return ApiResponse<AdminRoleDto>.Fail("Không tìm thấy vai trò.");

        if (role.IsSystem && !request.IsActive)
            return ApiResponse<AdminRoleDto>.Fail("Không thể tắt trạng thái hoạt động của vai trò hệ thống.");

        var normalizedPerms = role.IsSystem
            ? AdminRbacCatalog.FullPermissions()
            : AdminRbacCatalog.Normalize(request.Permissions);

        role.Name = request.Name.Trim();
        role.Description = request.Description?.Trim();
        role.IsActive = request.IsActive;
        role.PermissionsJson = JsonSerializer.Serialize(normalizedPerms);
        role.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        var count = await _db.Users.CountAsync(u => u.AdminRoleId == role.Id, ct);
        return ApiResponse<AdminRoleDto>.Ok(new AdminRoleDto(
            role.Id, role.Code, role.Name, role.Description, role.IsActive, role.IsSystem,
            normalizedPerms, count, role.CreatedAt, role.UpdatedAt), "Cập nhật vai trò thành công.");
    }
}

public record DeleteAdminRoleCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class DeleteAdminRoleCommandHandler : IRequestHandler<DeleteAdminRoleCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DeleteAdminRoleCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DeleteAdminRoleCommand request, CancellationToken ct)
    {
        var role = await _db.AdminRoles.FirstOrDefaultAsync(r => r.Id == request.Id, ct);
        if (role == null) return ApiResponse<string>.Fail("Không tìm thấy vai trò.");
        if (role.IsSystem) return ApiResponse<string>.Fail("Không thể xóa vai trò hệ thống mặc định.");
        if (await _db.Users.AnyAsync(u => u.AdminRoleId == role.Id, ct))
            return ApiResponse<string>.Fail("Vai trò này đang được gán cho tài khoản quản trị. Hãy chuyển vai trò khác trước khi xóa.");

        _db.AdminRoles.Remove(role);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã xóa vai trò.");
    }
}

// ---------- Quản trị viên (CHỈ tài khoản Admin, tách biệt Khách hàng) ----------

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

public record CreateAdminUserCommand(
    string Email,
    string FullName,
    string Password,
    string? PhoneNumber,
    Guid AdminRoleId) : IRequest<ApiResponse<AdminUserDto>>;

public class CreateAdminUserCommandValidator : AbstractValidator<CreateAdminUserCommand>
{
    public CreateAdminUserCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().WithMessage("Email không được để trống.")
            .EmailAddress().WithMessage("Email không đúng định dạng.").MaximumLength(150);
        RuleFor(x => x.FullName).NotEmpty().WithMessage("Họ tên không được để trống.").MaximumLength(150);
        RuleFor(x => x.Password).NotEmpty().WithMessage("Mật khẩu không được để trống.")
            .Must(p => PasswordPolicy.Validate(p) == null)
            .WithMessage(x => PasswordPolicy.Validate(x.Password) ?? "Mật khẩu không hợp lệ.");
        RuleFor(x => x.PhoneNumber)
            .Matches(@"^0\d{9}$").When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber))
            .WithMessage("Số điện thoại không đúng định dạng.");
        RuleFor(x => x.AdminRoleId).NotEmpty().WithMessage("Vui lòng chọn vai trò quản trị.");
    }
}

public class CreateAdminUserCommandHandler : IRequestHandler<CreateAdminUserCommand, ApiResponse<AdminUserDto>>
{
    private readonly AppDbContext _db;
    public CreateAdminUserCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminUserDto>> Handle(CreateAdminUserCommand request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email.ToLower() == email, ct))
            return ApiResponse<AdminUserDto>.Fail("Email đã tồn tại.");

        var role = await _db.AdminRoles.FirstOrDefaultAsync(r => r.Id == request.AdminRoleId, ct);
        if (role == null || !role.IsActive)
            return ApiResponse<AdminUserDto>.Fail("Vai trò quản trị không tồn tại hoặc đã ngừng hoạt động.");

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = email,
            FullName = request.FullName.Trim(),
            PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = role.Code == "ROLE_SUPERADMIN" ? "SuperAdmin" : "AdminStaff",
            AdminRoleId = role.Id,
            EmailVerified = true,
            EmailVerifiedAt = DateTime.UtcNow,
            CreatedAt = DateTime.UtcNow
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return ApiResponse<AdminUserDto>.Ok(new AdminUserDto(
            user.Id, user.Email, user.FullName, user.PhoneNumber, user.Role,
            role.Id, role.Code, role.Name, user.IsLocked, user.CreatedAt, user.LastLoginAt),
            $"Đã tạo tài khoản quản trị {user.Email}.");
    }
}

public record UpdateAdminUserCommand(
    Guid Id,
    Guid ActorAdminId,
    string FullName,
    string? PhoneNumber,
    Guid AdminRoleId,
    bool IsLocked) : IRequest<ApiResponse<AdminUserDto>>;

public class UpdateAdminUserCommandValidator : AbstractValidator<UpdateAdminUserCommand>
{
    public UpdateAdminUserCommandValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().WithMessage("Họ tên không được để trống.").MaximumLength(150);
        RuleFor(x => x.PhoneNumber)
            .Matches(@"^0\d{9}$").When(x => !string.IsNullOrWhiteSpace(x.PhoneNumber))
            .WithMessage("Số điện thoại không đúng định dạng.");
        RuleFor(x => x.AdminRoleId).NotEmpty().WithMessage("Vui lòng chọn vai trò quản trị.");
    }
}

public class UpdateAdminUserCommandHandler : IRequestHandler<UpdateAdminUserCommand, ApiResponse<AdminUserDto>>
{
    private readonly AppDbContext _db;
    public UpdateAdminUserCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminUserDto>> Handle(UpdateAdminUserCommand request, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.Id, ct);
        if (user == null || user.Role == "Customer")
            return ApiResponse<AdminUserDto>.Fail("Không tìm thấy tài khoản quản trị.");

        if (user.Id == request.ActorAdminId)
        {
            if (request.IsLocked)
                return ApiResponse<AdminUserDto>.Fail("Không thể tự khóa tài khoản đang đăng nhập.");
            if (user.AdminRoleId != request.AdminRoleId)
                return ApiResponse<AdminUserDto>.Fail("Không thể tự đổi vai trò của tài khoản đang đăng nhập.");
        }

        var role = await _db.AdminRoles.FirstOrDefaultAsync(r => r.Id == request.AdminRoleId, ct);
        if (role == null || !role.IsActive)
            return ApiResponse<AdminUserDto>.Fail("Vai trò quản trị không tồn tại hoặc đã ngừng hoạt động.");

        var nextSystemRole = role.Code == "ROLE_SUPERADMIN" ? "SuperAdmin" : "AdminStaff";
        if (user.Role == "SuperAdmin" && (nextSystemRole != "SuperAdmin" || request.IsLocked))
        {
            var otherActiveSuperAdmins = await _db.Users
                .CountAsync(u => u.Id != user.Id && u.Role == "SuperAdmin" && !u.IsLocked, ct);
            if (otherActiveSuperAdmins == 0)
                return ApiResponse<AdminUserDto>.Fail("Hệ thống phải giữ lại ít nhất 1 SuperAdmin đang hoạt động.");
        }

        var authChanged = user.Role != nextSystemRole || user.AdminRoleId != role.Id || user.IsLocked != request.IsLocked;
        user.FullName = request.FullName.Trim();
        user.PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();
        user.AdminRoleId = role.Id;
        user.Role = nextSystemRole;
        user.IsLocked = request.IsLocked;
        if (authChanged) user.TokenVersion++;

        await _db.SaveChangesAsync(ct);

        return ApiResponse<AdminUserDto>.Ok(new AdminUserDto(
            user.Id, user.Email, user.FullName, user.PhoneNumber, user.Role,
            role.Id, role.Code, role.Name, user.IsLocked, user.CreatedAt, user.LastLoginAt),
            $"Đã cập nhật tài khoản quản trị {user.Email}.");
    }
}
