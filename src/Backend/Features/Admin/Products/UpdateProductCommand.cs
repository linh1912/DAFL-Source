using System.Text.Json;
using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Products;

public record UpdateProductCommand(
    Guid Id, string Name, Guid CategoryId, decimal Price, decimal? OriginalPrice, int Stock,
    string Description, string ImageUrl, bool IsActive, List<string>? ImageUrls = null) : IRequest<ApiResponse<AdminProductDto>>;

public class UpdateProductCommandValidator : AbstractValidator<UpdateProductCommand>
{
    public UpdateProductCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().Length(3, 120).WithMessage("Tên sản phẩm phải có từ 3 đến 120 ký tự.");
        RuleFor(x => x.Price).GreaterThan(0).WithMessage("Giá bán phải lớn hơn 0.");
        RuleFor(x => x.OriginalPrice).GreaterThanOrEqualTo(x => x.Price)
            .When(x => x.OriginalPrice.HasValue).WithMessage("Giá gốc phải lớn hơn hoặc bằng giá bán.");
        RuleFor(x => x.Stock).GreaterThanOrEqualTo(0).WithMessage("Tồn kho không được âm.");
        RuleFor(x => x.CategoryId).NotEmpty().WithMessage("Sản phẩm phải thuộc 1 danh mục.");
        RuleForEach(x => x.ImageUrls).MaximumLength(1000).WithMessage("Đường dẫn ảnh quá dài.")
            .When(x => x.ImageUrls != null);
    }
}

public class UpdateProductCommandHandler : IRequestHandler<UpdateProductCommand, ApiResponse<AdminProductDto>>
{
    private readonly AppDbContext _db;
    public UpdateProductCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminProductDto>> Handle(UpdateProductCommand request, CancellationToken ct)
    {
        var product = await _db.Products.Include(p => p.Category).FirstOrDefaultAsync(p => p.Id == request.Id, ct);
        if (product == null || product.IsDeleted) return ApiResponse<AdminProductDto>.Fail("Không tìm thấy sản phẩm.");
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == request.CategoryId, ct);
        if (category == null) return ApiResponse<AdminProductDto>.Fail("Danh mục không tồn tại.");
        if (!category.IsActive) return ApiResponse<AdminProductDto>.Fail("Sản phẩm phải thuộc 1 danh mục đang hiển thị.");

        product.Name = request.Name.Trim();
        product.CategoryId = request.CategoryId;
        product.Price = request.Price;
        product.OriginalPrice = request.OriginalPrice;
        product.Stock = request.Stock;
        product.Description = request.Description ?? string.Empty;
        // Thư viện ảnh (đợt redesign form admin): chỉ khi client gửi ImageUrls thì mới
        // động tới ImagesJson (gửi [] = xóa hết thư viện); gửi null = giữ nguyên thư
        // viện cũ (tương thích client cũ chỉ gửi ImageUrl). ImageUrl rỗng + có ImageUrls
        // thì ảnh đầu tiên làm đại diện, như lúc tạo mới.
        if (request.ImageUrls != null)
        {
            var imageUrls = CreateProductCommandHandler.CleanImageUrls(request.ImageUrls);
            product.ImagesJson = imageUrls.Count > 0 ? JsonSerializer.Serialize(imageUrls) : null;
            product.ImageUrl = string.IsNullOrWhiteSpace(request.ImageUrl) && imageUrls.Count > 0
                ? imageUrls[0] : (request.ImageUrl ?? string.Empty);
        }
        else
        {
            product.ImageUrl = request.ImageUrl ?? string.Empty;
        }
        product.IsActive = request.IsActive;
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminProductDto>.Ok(CreateProductCommandHandler.ToDto(product, category.Name), "Cập nhật sản phẩm thành công.");
    }
}
