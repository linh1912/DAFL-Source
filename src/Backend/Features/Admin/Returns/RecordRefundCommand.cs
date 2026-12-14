using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Returns;

/// <summary>Admin ghi nhận đã hoàn tiền (§9.2): nhập mã giao dịch hoàn → RefundRecord sang "Đã hoàn tiền".</summary>
public record RecordRefundCommand(Guid RefundId, string TransactionCode) : IRequest<ApiResponse<string>>;

public class RecordRefundCommandValidator : AbstractValidator<RecordRefundCommand>
{
    public RecordRefundCommandValidator()
    {
        RuleFor(x => x.TransactionCode).NotEmpty().Length(3, 100).WithMessage("Mã giao dịch hoàn tiền phải có từ 3 đến 100 ký tự.");
    }
}

public class RecordRefundCommandHandler : IRequestHandler<RecordRefundCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public RecordRefundCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(RecordRefundCommand request, CancellationToken ct)
    {
        var refund = await _db.RefundRecords.FirstOrDefaultAsync(r => r.Id == request.RefundId, ct);
        if (refund == null) return ApiResponse<string>.Fail("Không tìm thấy bản ghi hoàn tiền.");
        if (refund.Status == "Refunded") return ApiResponse<string>.Fail("Khoản hoàn tiền này đã được ghi nhận trước đó.");
        refund.Status = "Refunded";
        refund.TransactionCode = request.TransactionCode.Trim();
        refund.RefundedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã ghi nhận hoàn tiền.");
    }
}
