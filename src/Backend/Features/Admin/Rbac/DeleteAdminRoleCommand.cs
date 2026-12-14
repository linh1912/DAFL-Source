using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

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
