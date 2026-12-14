using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Customers;

public record ListCustomersQuery(string? Search, string? Tier, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<AdminCustomerDto>>>;

public class ListCustomersQueryHandler : IRequestHandler<ListCustomersQuery, ApiResponse<List<AdminCustomerDto>>>
{
    private readonly AppDbContext _db;
    public ListCustomersQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AdminCustomerDto>>> Handle(ListCustomersQuery request, CancellationToken ct)
    {
        var query = _db.Users.AsNoTracking().Where(u => u.Role == "Customer").AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLower();
            query = query.Where(u => u.Email.ToLower().Contains(s) || u.FullName.ToLower().Contains(s)
                || (u.PhoneNumber != null && u.PhoneNumber.Contains(s)));
        }
        if (!string.IsNullOrWhiteSpace(request.Tier))
            query = query.Where(u => u.MembershipTier == request.Tier.Trim());
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var users = await query.OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var ids = users.Select(u => u.Id).ToList();
        var counts = await _db.Orders.Where(o => o.UserId.HasValue && ids.Contains(o.UserId.Value))
            .GroupBy(o => o.UserId!.Value).Select(g => new { UserId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.UserId, x => x.Count, ct);
        // Số dư điểm khả dụng (đợt 13): tổng RemainingPoints của các lô dương chưa hết hạn
        // — cùng định nghĩa với MembershipService.AvailablePointsAsync, tính gộp 1 query cho cả trang.
        var now = DateTime.UtcNow;
        var points = await _db.PointTransactions
            .Where(p => ids.Contains(p.UserId) && p.RemainingPoints.HasValue && p.RemainingPoints.Value > 0
                && (p.ExpiresAt == null || p.ExpiresAt.Value > now))
            .GroupBy(p => p.UserId)
            .Select(g => new { UserId = g.Key, Points = g.Sum(p => p.RemainingPoints ?? 0) })
            .ToDictionaryAsync(x => x.UserId, x => x.Points, ct);
        return ApiResponse<List<AdminCustomerDto>>.Ok(users.Select(u => new AdminCustomerDto(
            u.Id, u.Email, u.FullName, u.PhoneNumber, u.Role, u.IsLocked, u.MembershipTier,
            u.TotalSpent12m, counts.GetValueOrDefault(u.Id), u.CreatedAt, u.LastLoginAt,
            points.GetValueOrDefault(u.Id))).ToList());
    }
}
