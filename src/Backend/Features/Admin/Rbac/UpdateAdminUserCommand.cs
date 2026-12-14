using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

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
