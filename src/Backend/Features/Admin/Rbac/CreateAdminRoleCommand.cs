using System.Text.Json;
using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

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
