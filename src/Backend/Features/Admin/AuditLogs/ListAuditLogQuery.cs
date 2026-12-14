using DAFL.Backend.Common;
using DAFL.Backend.Features.Admin.Dashboard;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.AuditLogs;

public record ListAuditLogQuery(string? Action, Guid? ActorId, DateTime? From, DateTime? To, int Page = 1, int PageSize = 20)
    : IRequest<ApiResponse<List<AuditLogDto>>>;

public class ListAuditLogQueryHandler : IRequestHandler<ListAuditLogQuery, ApiResponse<List<AuditLogDto>>>
{
    private readonly AppDbContext _db;
    public ListAuditLogQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<List<AuditLogDto>>> Handle(ListAuditLogQuery request, CancellationToken ct)
    {
        var query = _db.AuditLogs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(request.Action)) query = query.Where(a => a.Action == request.Action.Trim());
        if (request.ActorId.HasValue) query = query.Where(a => a.ActorId == request.ActorId.Value);
        if (request.From.HasValue)
        {
            var fromUtc = GetAdminDashboardQueryHandler.ToUtcDayStart(request.From.Value);
            query = query.Where(a => a.CreatedAt >= fromUtc);
        }
        if (request.To.HasValue)
        {
            var toUtc = GetAdminDashboardQueryHandler.ToUtcDayEnd(request.To.Value);
            query = query.Where(a => a.CreatedAt <= toUtc);
        }
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 100);
        var logs = await query.OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(a => new AuditLogDto(a.Id, a.ActorEmail, a.Action, a.EntityType, a.EntityId,
                a.OldValueJson, a.NewValueJson, a.IpAddress, a.CreatedAt)).ToListAsync(ct);
        return ApiResponse<List<AuditLogDto>>.Ok(logs);
    }
}
