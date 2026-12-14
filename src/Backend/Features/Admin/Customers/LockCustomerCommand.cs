using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Customers;

public record LockCustomerCommand(Guid UserId, string? Reason) : IRequest<ApiResponse<string>>;

public class LockCustomerCommandHandler : IRequestHandler<LockCustomerCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public LockCustomerCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(LockCustomerCommand request, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.UserId, ct);
        if (user == null) return ApiResponse<string>.Fail("Không tìm thấy tài khoản.");
        if (user.Role != "Customer") return ApiResponse<string>.Fail("Không thể khóa tài khoản quản trị.");
        if (user.IsLocked) return ApiResponse<string>.Fail("Tài khoản đã bị khóa trước đó.");
        user.IsLocked = true;
        user.TokenVersion++; // hủy JWT đang sống của tài khoản bị khóa
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã khóa tài khoản. Tài khoản bị khóa không đăng nhập và không checkout được.");
    }
}
