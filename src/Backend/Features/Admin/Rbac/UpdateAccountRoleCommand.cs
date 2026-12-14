using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

public record UpdateAccountRoleCommand(Guid TargetUserId, Guid ActorAdminId, string NewRole)
    : IRequest<ApiResponse<AdminAccountRoleDto>>;

public class UpdateAccountRoleCommandHandler : IRequestHandler<UpdateAccountRoleCommand, ApiResponse<AdminAccountRoleDto>>
{
    private readonly AppDbContext _db;
    public UpdateAccountRoleCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminAccountRoleDto>> Handle(UpdateAccountRoleCommand request, CancellationToken ct)
    {
        var role = request.NewRole?.Trim();
        if (role is not ("SuperAdmin" or "Customer"))
            return ApiResponse<AdminAccountRoleDto>.Fail("Vai trò không hợp lệ. Hệ thống chỉ hỗ trợ SuperAdmin và Customer.");

        if (request.TargetUserId == request.ActorAdminId)
            return ApiResponse<AdminAccountRoleDto>.Fail("Không thể tự thay đổi vai trò của tài khoản đang đăng nhập.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.TargetUserId, ct);
        if (user == null)
            return ApiResponse<AdminAccountRoleDto>.Fail("Không tìm thấy tài khoản.");

        if (user.Role == role)
            return ApiResponse<AdminAccountRoleDto>.Ok(new AdminAccountRoleDto(
                user.Id, user.Email, user.FullName, user.PhoneNumber, user.Role, user.IsLocked, user.CreatedAt, user.LastLoginAt),
                "Vai trò tài khoản không thay đổi.");

        if (user.Role == "SuperAdmin" && role == "Customer")
        {
            var activeAdmins = await _db.Users.CountAsync(u => u.Role == "SuperAdmin" && !u.IsLocked, ct);
            if (activeAdmins <= 1)
                return ApiResponse<AdminAccountRoleDto>.Fail("Hệ thống phải giữ lại ít nhất 1 tài khoản SuperAdmin đang hoạt động.");
        }

        user.Role = role;
        user.TokenVersion++; // Buộc đăng nhập lại để cập nhật quyền
        await _db.SaveChangesAsync(ct);

        return ApiResponse<AdminAccountRoleDto>.Ok(new AdminAccountRoleDto(
            user.Id, user.Email, user.FullName, user.PhoneNumber, user.Role, user.IsLocked, user.CreatedAt, user.LastLoginAt),
            $"Đã cập nhật vai trò tài khoản {user.Email} thành {role}.");
    }
}
