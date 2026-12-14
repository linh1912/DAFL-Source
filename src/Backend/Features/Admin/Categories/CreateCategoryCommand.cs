using DAFL.Backend.Common;
using DAFL.Backend.Features.Admin.Products;
using DAFL.Backend.Infrastructure.Data;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Categories;

public record CreateCategoryCommand(string Name, string? Description, string? Slug = null, int SortOrder = 0, string? IconUrl = null)
    : IRequest<ApiResponse<AdminCategoryDto>>;

public class CreateCategoryCommandValidator : AbstractValidator<CreateCategoryCommand>
{
    public CreateCategoryCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().Length(2, 150).WithMessage("Tên danh mục phải có từ 2 đến 150 ký tự.");
        RuleFor(x => x.Description).MaximumLength(1000).WithMessage("Mô tả tối đa 1000 ký tự.");
        RuleFor(x => x.IconUrl).MaximumLength(500).WithMessage("Đường dẫn icon quá dài.");
    }
}

public class CreateCategoryCommandHandler : IRequestHandler<CreateCategoryCommand, ApiResponse<AdminCategoryDto>>
{
    private readonly AppDbContext _db;
    public CreateCategoryCommandHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminCategoryDto>> Handle(CreateCategoryCommand request, CancellationToken ct)
    {
        var slug = string.IsNullOrWhiteSpace(request.Slug) ? CreateProductCommandHandler.Slugify(request.Name) : CreateProductCommandHandler.Slugify(request.Slug);
        if (await _db.Categories.AnyAsync(c => c.Slug == slug, ct))
            return ApiResponse<AdminCategoryDto>.Fail("Slug danh mục đã tồn tại.");
        var category = new Category
        {
            Id = Guid.NewGuid(), Name = request.Name.Trim(), Slug = slug,
            Description = request.Description?.Trim(), IsActive = true, SortOrder = request.SortOrder,
            IconUrl = string.IsNullOrWhiteSpace(request.IconUrl) ? null : request.IconUrl.Trim(),
            CreatedAt = DateTime.UtcNow
        };
        _db.Categories.Add(category);
        await _db.SaveChangesAsync(ct);
        return ApiResponse<AdminCategoryDto>.Ok(new AdminCategoryDto(category.Id, category.Name, category.Slug, category.Description, category.IsActive, category.SortOrder, 0, category.IconUrl), "Tạo danh mục thành công.");
    }
}
