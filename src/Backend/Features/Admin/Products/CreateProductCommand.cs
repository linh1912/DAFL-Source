using System.Globalization;
using System.Text;
using System.Text.Json;
using DAFL.Backend.Common;
using DAFL.Backend.Features.Products;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Products;

public record CreateProductCommand(
    string Name, Guid CategoryId, decimal Price, decimal? OriginalPrice, int Stock,
    string Description, string ImageUrl, string? Slug = null, List<string>? ImageUrls = null) : IRequest<ApiResponse<AdminProductDto>>;

public class CreateProductCommandValidator : AbstractValidator<CreateProductCommand>
{
    public CreateProductCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().WithMessage("Tên sản phẩm không được để trống.")
            .Length(3, 120).WithMessage("Tên sản phẩm phải có từ 3 đến 120 ký tự.");
        RuleFor(x => x.Price).GreaterThan(0).WithMessage("Giá bán phải lớn hơn 0.");
        RuleFor(x => x.OriginalPrice).GreaterThanOrEqualTo(x => x.Price)
            .When(x => x.OriginalPrice.HasValue).WithMessage("Giá gốc phải lớn hơn hoặc bằng giá bán.");
        RuleFor(x => x.Stock).GreaterThanOrEqualTo(0).WithMessage("Tồn kho không được âm.");
        RuleFor(x => x.CategoryId).NotEmpty().WithMessage("Sản phẩm phải thuộc 1 danh mục.");
        RuleFor(x => x.Description).MaximumLength(5000).WithMessage("Mô tả tối đa 5000 ký tự.");
        RuleFor(x => x.ImageUrl).MaximumLength(1000).WithMessage("Đường dẫn ảnh quá dài.");
        RuleForEach(x => x.ImageUrls).MaximumLength(1000).WithMessage("Đường dẫn ảnh quá dài.")
            .When(x => x.ImageUrls != null);
    }
}

public class CreateProductCommandHandler : IRequestHandler<CreateProductCommand, ApiResponse<AdminProductDto>>
{
    private readonly AppDbContext _db;
    public CreateProductCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminProductDto>> Handle(CreateProductCommand request, CancellationToken ct)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == request.CategoryId, ct);
        if (category == null) return ApiResponse<AdminProductDto>.Fail("Danh mục không tồn tại.");
        if (!category.IsActive) return ApiResponse<AdminProductDto>.Fail("Sản phẩm phải thuộc 1 danh mục đang hiển thị.");

        var slug = string.IsNullOrWhiteSpace(request.Slug) ? Slugify(request.Name) : Slugify(request.Slug);
        if (await _db.Products.AnyAsync(p => p.Slug == slug, ct))
            return ApiResponse<AdminProductDto>.Fail("Slug sản phẩm đã tồn tại.");

        // Thư viện ảnh (đợt redesign form admin): ImageUrls → ImagesJson (JSON).
        // Tương thích cũ: client chỉ gửi ImageUrl như trước thì ImagesJson giữ null,
        // hành vi không đổi; nếu ImageUrl rỗng mà có ImageUrls thì ảnh đầu tiên làm đại diện.
        var imageUrls = CleanImageUrls(request.ImageUrls);
        var imageUrl = request.ImageUrl ?? string.Empty;
        if (string.IsNullOrWhiteSpace(imageUrl) && imageUrls.Count > 0) imageUrl = imageUrls[0];

        // Sản phẩm mới lưu ở trạng thái hiển thị ngay (IsActive = true) như hành vi seed;
        // admin tắt bằng nút Ẩn / Xóa mềm khi cần (§3.1: Draft chỉ là quy ước hiển thị, chưa có cột trạng thái riêng).
        var product = new Product
        {
            Id = Guid.NewGuid(), Name = request.Name.Trim(), Slug = slug, CategoryId = category.Id,
            Price = request.Price, OriginalPrice = request.OriginalPrice, Stock = request.Stock,
            Description = request.Description ?? string.Empty, ImageUrl = imageUrl,
            ImagesJson = imageUrls.Count > 0 ? JsonSerializer.Serialize(imageUrls) : null,
            IsActive = true, CreatedAt = DateTime.UtcNow
        };
        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminProductDto>.Ok(ToDto(product, category.Name), "Tạo sản phẩm thành công.");
    }

    /// <summary>Chuẩn hóa danh sách URL ảnh: bỏ rỗng/khoảng trắng, trim, khử trùng, giữ thứ tự.</summary>
    public static List<string> CleanImageUrls(List<string>? imageUrls)
        => (imageUrls ?? new List<string>())
            .Where(u => !string.IsNullOrWhiteSpace(u))
            .Select(u => u.Trim())
            .Distinct()
            .ToList();

    public static AdminProductDto ToDto(Product p, string categoryName) => new(
        p.Id, p.Name, p.Slug, p.CategoryId, categoryName, p.Price, p.OriginalPrice,
        p.Stock, p.ReservedStock, p.IsActive, p.ImageUrl, p.CreatedAt,
        GetProductDetailQueryHandler.ParseImages(p.ImagesJson, p.ImageUrl),
        p.Rating, p.ReviewCount, p.Description);

    public static string Slugify(string value)
    {
        var normalized = value.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder();
        foreach (var ch in normalized)
        {
            var cat = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (cat == UnicodeCategory.NonSpacingMark) continue;
            if (ch == 'đ') { sb.Append('d'); continue; }
            if (char.IsLetterOrDigit(ch)) sb.Append(ch);
            else if (ch is ' ' or '-' or '_') sb.Append('-');
        }
        var slug = sb.ToString();
        while (slug.Contains("--")) slug = slug.Replace("--", "-");
        return slug.Trim('-');
    }
}
