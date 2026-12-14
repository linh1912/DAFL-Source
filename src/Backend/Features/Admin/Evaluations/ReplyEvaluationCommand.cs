using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Evaluations;

public record ReplyEvaluationCommand(Guid Id, string Reply) : IRequest<ApiResponse<AdminEvaluationDto>>;

public class ReplyEvaluationCommandValidator : AbstractValidator<ReplyEvaluationCommand>
{
    public ReplyEvaluationCommandValidator()
    {
        RuleFor(x => x.Reply).NotEmpty().WithMessage("Vui lòng nhập nội dung phản hồi.")
            .MaximumLength(1000).WithMessage("Phản hồi tối đa 1000 ký tự.");
    }
}

public class ReplyEvaluationCommandHandler : IRequestHandler<ReplyEvaluationCommand, ApiResponse<AdminEvaluationDto>>
{
    private readonly AppDbContext _db;
    public ReplyEvaluationCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminEvaluationDto>> Handle(ReplyEvaluationCommand request, CancellationToken ct)
    {
        var e = await _db.Evaluations.Include(x => x.Product).FirstOrDefaultAsync(x => x.Id == request.Id, ct);
        if (e == null) return ApiResponse<AdminEvaluationDto>.Fail("Không tìm thấy đánh giá.");
        e.AdminReply = request.Reply.Trim();
        e.AdminRepliedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminEvaluationDto>.Ok(
            new AdminEvaluationDto(e.Id, e.ProductId, e.Product?.Name ?? string.Empty, e.UserId, e.UserName,
                e.Rating, e.Comment, e.CreatedAt, e.IsHidden, e.AdminReply, e.AdminRepliedAt, e.OrderId),
            "Đã gửi phản hồi đánh giá.");
    }
}
