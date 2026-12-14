namespace DAFL.Backend.Features.Admin.Membership;

public record MembershipConfigDto(string Tier, decimal MinSpent, int SpendPerPoint, int MaxPointsPercent, decimal? FreeShipThreshold);
