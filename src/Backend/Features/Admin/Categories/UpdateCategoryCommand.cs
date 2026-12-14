using DAFL.Backend.Common;
using DAFL.Backend.Features.Admin.Products;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Categories;

public record UpdateCategoryCommand(Guid Id, string Name, string? Description, bool IsActive, int SortOrder, string? Slug = null, string? IconUrl = null)
    : IRequest<ApiResponse<AdminCategoryDto>>;

public class UpdateCategoryCommandValidator : AbstractValidator<UpdateCategoryCommand>
{
    public UpdateCategoryCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().Length(2, 150).WithMessage("Tên danh mục phải có từ 2 đến 150 ký tự.");
        RuleFor(x => x.Slug).MaximumLength(150).WithMessage("Slug tối đa 150 ký tự.");
        RuleFor(x => x.IconUrl).MaximumLength(500).WithMessage("Đường dẫn icon quá dài.");
    }
}

public class UpdateCategoryCommandHandler : IRequestHandler<UpdateCategoryCommand, ApiResponse<AdminCategoryDto>>
{
    private readonly AppDbContext _db;
    public UpdateCategoryCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminCategoryDto>> Handle(UpdateCategoryCommand request, CancellationToken ct)
    {
        var category = await _db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == request.Id, ct);
        if (category == null) return ApiResponse<AdminCategoryDto>.Fail("Không tìm thấy danh mục.");
        category.Name = request.Name.Trim();
        category.Description = request.Description?.Trim();
        category.IsActive = request.IsActive;
        category.SortOrder = request.SortOrder;
        // Slug/IconUrl (đợt redesign form admin): null = giữ nguyên; Slug chỉ đổi khi
        // gửi lên khác rỗng (kiểm tra trùng trừ chính nó), IconUrl gửi "" = xóa icon.
        if (!string.IsNullOrWhiteSpace(request.Slug))
        {
            var slug = CreateProductCommandHandler.Slugify(request.Slug);
            if (string.IsNullOrWhiteSpace(slug)) return ApiResponse<AdminCategoryDto>.Fail("Slug không hợp lệ.");
            if (slug != category.Slug && await _db.Categories.AnyAsync(c => c.Slug == slug, ct))
                return ApiResponse<AdminCategoryDto>.Fail("Slug danh mục đã tồn tại.");
            category.Slug = slug;
        }
        if (request.IconUrl != null)
            category.IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim();
        await _db.SaveChangesAsync(ct);
        var count = await _db.Products.CountAsync(p => p.CategoryId == category.Id && !p.IsDeleted, ct);
        return ApiResponse<AdminCategoryDto>.Ok(new AdminCategoryDto(category.Id, category.Name, category.Slug, category.Description, category.IsActive, category.SortOrder, count, category.IconUrl), "Cập nhật danh mục thành công.");
    }
}
