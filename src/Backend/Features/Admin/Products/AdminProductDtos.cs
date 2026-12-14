namespace DAFL.Backend.Features.Admin.Products;

public record AdminProductDto(Guid Id, string Name, string Slug, Guid CategoryId, string CategoryName,
    decimal Price, decimal? OriginalPrice, int Stock, int ReservedStock, bool IsActive, string ImageUrl, DateTime CreatedAt,
    List<string> ImageUrls, double Rating = 0, int ReviewCount = 0, string Description = "");
