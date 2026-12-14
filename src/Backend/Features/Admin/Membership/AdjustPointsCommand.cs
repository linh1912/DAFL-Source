using DAFL.Backend.Common;
using DAFL.Backend.Features.Membership;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Membership;

/// <summary>Điều chỉnh điểm thủ công (§5.3): tối đa 1.000 điểm/lần, bắt buộc có lý do, luôn có AuditLog.</summary>
public record AdjustPointsCommand(Guid UserId, int Points, string Reason) : IRequest<ApiResponse<string>>;

public class AdjustPointsCommandValidator : AbstractValidator<AdjustPointsCommand>
{
    public AdjustPointsCommandValidator()
    {
        RuleFor(x => x.Points).NotEqual(0).WithMessage("Số điểm điều chỉnh không được bằng 0.")
            .Must(p => Math.Abs(p) <= 1000).WithMessage("Số điểm chỉnh 1 lần không quá 1.000 điểm.");
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500).WithMessage("Điều chỉnh điểm bắt buộc phải có lý do.");
    }
}

public class AdjustPointsCommandHandler : IRequestHandler<AdjustPointsCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public AdjustPointsCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(AdjustPointsCommand request, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.UserId, ct);
        if (user == null) return ApiResponse<string>.Fail("Không tìm thấy tài khoản.");
        if (user.Role != "Customer") return ApiResponse<string>.Fail("Chỉ điều chỉnh điểm cho tài khoản khách hàng.");
        if (request.Points < 0)
        {
            var balance = await MembershipService.AvailablePointsAsync(_db, user.Id, ct);
            if (balance + request.Points < 0)
                return ApiResponse<string>.Fail($"Không thể trừ {Math.Abs(request.Points)} điểm — số dư khả dụng chỉ còn {balance} điểm.");
            // Trừ FIFO khỏi các lô còn lại rồi ghi 1 dòng ADMIN_ADJUST âm duy nhất.
            var ok = await MembershipService.DeductFromLotsAsync(_db, user.Id, Math.Abs(request.Points), ct);
            if (!ok) return ApiResponse<string>.Fail("Không đủ điểm khả dụng để trừ.");
            _db.PointTransactions.Add(new PointTransaction
            {
                Id = Guid.NewGuid(), UserId = user.Id, OrderId = null, Type = "ADMIN_ADJUST",
                Points = request.Points, RemainingPoints = null, ExpiresAt = null,
                Reason = "Admin trừ điểm: " + request.Reason, CreatedAt = DateTime.UtcNow
            });
        }
        else
        {
            var now = DateTime.UtcNow;
            _db.PointTransactions.Add(new PointTransaction
            {
                Id = Guid.NewGuid(), UserId = user.Id, OrderId = null, Type = "ADMIN_ADJUST",
                Points = request.Points, RemainingPoints = request.Points, ExpiresAt = now.AddMonths(12),
                Reason = "Admin cộng điểm: " + request.Reason, CreatedAt = now
            });
        }
        await _db.SaveChangesAsync(ct);
        var newBalance = await MembershipService.AvailablePointsAsync(_db, user.Id, ct);
        return ApiResponse<string>.Ok($"Đã điều chỉnh điểm. Số dư hiện tại: {newBalance} điểm.");
    }
}
