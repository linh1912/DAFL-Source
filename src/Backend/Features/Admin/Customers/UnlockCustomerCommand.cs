using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Customers;

public record UnlockCustomerCommand(Guid UserId) : IRequest<ApiResponse<string>>;

public class UnlockCustomerCommandHandler : IRequestHandler<UnlockCustomerCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public UnlockCustomerCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(UnlockCustomerCommand request, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.UserId, ct);
        if (user == null) return ApiResponse<string>.Fail("Không tìm thấy tài khoản.");
        if (!user.IsLocked) return ApiResponse<string>.Fail("Tài khoản không bị khóa.");
        user.IsLocked = false;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã mở khóa tài khoản.");
    }
}
