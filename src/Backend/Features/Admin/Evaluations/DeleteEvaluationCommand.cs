using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Evaluations;

public record DeleteEvaluationCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class DeleteEvaluationCommandHandler : IRequestHandler<DeleteEvaluationCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DeleteEvaluationCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DeleteEvaluationCommand request, CancellationToken ct)
    {
        var evaluation = await _db.Evaluations.FirstOrDefaultAsync(e => e.Id == request.Id, ct);
        if (evaluation == null) return ApiResponse<string>.Fail("Không tìm thấy đánh giá.");

        var product = await _db.Products
            .Include(p => p.Evaluations)
            .FirstOrDefaultAsync(p => p.Id == evaluation.ProductId, ct);

        _db.Evaluations.Remove(evaluation);
        if (product != null)
        {
            product.Evaluations.Remove(evaluation);
            var visible = product.Evaluations.Where(e => !e.IsHidden).ToList();
            product.ReviewCount = visible.Count;
            product.Rating = visible.Count == 0 ? 0 : Math.Round(visible.Average(e => e.Rating), 1);
        }

        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã xóa đánh giá.");
    }
}
