using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Evaluations;

public record SetEvaluationVisibilityCommand(Guid Id, bool IsHidden) : IRequest<ApiResponse<AdminEvaluationDto>>;

public class SetEvaluationVisibilityCommandHandler : IRequestHandler<SetEvaluationVisibilityCommand, ApiResponse<AdminEvaluationDto>>
{
    private readonly AppDbContext _db;
    public SetEvaluationVisibilityCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminEvaluationDto>> Handle(SetEvaluationVisibilityCommand request, CancellationToken ct)
    {
        var e = await _db.Evaluations.Include(x => x.Product).ThenInclude(p => p!.Evaluations)
            .FirstOrDefaultAsync(x => x.Id == request.Id, ct);
        if (e == null) return ApiResponse<AdminEvaluationDto>.Fail("Không tìm thấy đánh giá.");

        e.IsHidden = request.IsHidden;
        if (e.Product != null)
        {
            var visible = e.Product.Evaluations.Where(x => !x.IsHidden).ToList();
            e.Product.ReviewCount = visible.Count;
            e.Product.Rating = visible.Count == 0 ? 0 : Math.Round(visible.Average(x => x.Rating), 1);
        }

        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminEvaluationDto>.Ok(
            new AdminEvaluationDto(e.Id, e.ProductId, e.Product?.Name ?? string.Empty, e.UserId, e.UserName,
                e.Rating, e.Comment, e.CreatedAt, e.IsHidden, e.AdminReply, e.AdminRepliedAt, e.OrderId),
            request.IsHidden ? "Đã ẩn đánh giá vi phạm khỏi trang sản phẩm." : "Đã hiển thị lại đánh giá.");
    }
}
