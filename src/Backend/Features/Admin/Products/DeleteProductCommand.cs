using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Products;

/// <summary>Xóa mềm (§3.1): sản phẩm đã từng có đơn chỉ ẩn + đánh dấu IsDeleted, giữ lịch sử đơn nguyên vẹn.</summary>
public record DeleteProductCommand(Guid Id) : IRequest<ApiResponse<string>>;

public class DeleteProductCommandHandler : IRequestHandler<DeleteProductCommand, ApiResponse<string>>
{
    private readonly AppDbContext _db;
    public DeleteProductCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<string>> Handle(DeleteProductCommand request, CancellationToken ct)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == request.Id, ct);
        if (product == null || product.IsDeleted) return ApiResponse<string>.Fail("Không tìm thấy sản phẩm.");
        product.IsActive = false;
        product.IsDeleted = true;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<string>.Ok("Đã xóa sản phẩm (xóa mềm — lịch sử đơn được giữ nguyên).");
    }
}
