namespace DAFL.Backend.Features.Admin.Promotions;

public record AdminPromotionDto(
    Guid Id, string Code, string Description, string DiscountType, decimal DiscountValue,
    decimal MinOrderAmount, decimal? MaxDiscountAmount, DateTime? StartDate, DateTime? ExpiryDate,
    int? MaxUses, int UsedCount, int? MaxUsesPerUser, string? MinTier, string ScopeType,
    string Status, bool IsActive, string? DisabledReason, Guid? OwnerUserId, DateTime CreatedAt);

public record PromotionUsageDto(Guid Id, Guid UserId, string UserEmail, Guid OrderId, string? OrderDisplayCode, decimal DiscountAmount, DateTime CreatedAt);
