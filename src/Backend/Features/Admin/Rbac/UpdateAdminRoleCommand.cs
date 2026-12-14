using System.Text.Json;
using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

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
