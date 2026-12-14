namespace DAFL.Backend.Features.Admin.Categories;

public record AdminCategoryDto(Guid Id, string Name, string Slug, string? Description, bool IsActive, int SortOrder, int ProductCount, string? IconUrl = null);
