namespace DAFL.Backend.Features.Admin.Rbac;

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

public record AdminRoleDefinitionDto(
    string Role,
    string DisplayName,
    string Description,
    int AccountCount,
    List<string> Permissions);

public record AdminAccountRoleDto(
    Guid Id,
    string Email,
    string FullName,
    string? PhoneNumber,
    string Role,
    bool IsLocked,
    DateTime CreatedAt,
    DateTime? LastLoginAt);

public record AdminPermissionsOverviewDto(
    List<AdminRoleDefinitionDto> Roles,
    List<AdminAccountRoleDto> Accounts,
    Guid CurrentAdminId);
