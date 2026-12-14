namespace DAFL.Backend.Features.Admin.Dashboard;

public record AdminDashboardDto(
    decimal RevenueToday, decimal RevenueThisMonth, int PendingOrders, int NewCustomers30d,
    Dictionary<string, int> OrdersByStatus,
    List<LowStockDto> LowStockProducts, List<ExpiringVoucherDto> ExpiringVouchers);

public record LowStockDto(Guid Id, string Name, int Stock);

public record ExpiringVoucherDto(string Code, int UsedCount, int? MaxUses, DateTime? ExpiryDate);

public record RevenueReportDto(
    List<DailyRevenueDto> ByDay, List<TopProductDto> TopProducts,
    int TotalOrders, int CancelledOrders, decimal CancelRate,
    int VoucherOrders, decimal VoucherUsageRate);

public record DailyRevenueDto(DateTime Date, decimal Revenue, int Orders);

public record TopProductDto(Guid ProductId, string ProductName, int Quantity, decimal Revenue);
