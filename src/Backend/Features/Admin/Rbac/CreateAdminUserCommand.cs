using DAFL.Backend.Common;
using DAFL.Backend.Features.Auth;
using DAFL.Backend.Infrastructure.Auth;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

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
