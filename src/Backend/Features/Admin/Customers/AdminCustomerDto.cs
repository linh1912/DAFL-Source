namespace DAFL.Backend.Features.Admin.Customers;

public record AdminCustomerDto(Guid Id, string Email, string FullName, string? PhoneNumber,
    string Role, bool IsLocked, string MembershipTier, decimal TotalSpent12m, int OrderCount,
    DateTime CreatedAt, DateTime? LastLoginAt, int AvailablePoints);
