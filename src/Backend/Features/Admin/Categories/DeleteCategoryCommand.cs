using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Categories;

public record DeleteCategoryCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class DeleteCategoryCommandHandler : IRequestHandler<DeleteCategoryCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DeleteCategoryCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DeleteCategoryCommand request, CancellationToken ct)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == request.Id, ct);
        if (category == null) return ApiResponse<string>.Fail("Không tìm thấy danh mục.");
        // Không xóa được danh mục đang có sản phẩm (§3).
        if (await _db.Products.AnyAsync(p => p.CategoryId == category.Id && !p.IsDeleted, ct))
            return ApiResponse<string>.Fail("Không thể xóa danh mục đang có sản phẩm. Hãy chuyển hoặc xóa sản phẩm trước.");
        _db.Categories.Remove(category);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã xóa danh mục.");
    }
}
