using System.Text.Json;
using DAFL.Backend.Infrastructure.Data;

namespace DAFL.Backend.Infrastructure.Audit;

/// <summary>Ghi nhật ký thao tác quản trị (AuditLog) và trích xuất IP client.</summary>
public static class AuditLogWriter
{
    /// <summary>Ghi 1 dòng AuditLog cho hành động admin (§1.3). Không bao giờ ném lỗi ra ngoài — log lỗi rồi thôi.</summary>
    public static async Task WriteAuditAsync(
        AppDbContext db, User actor, string action,
        string? entityType, string? entityId,
        object? oldValue, object? newValue, string? ipAddress,
        CancellationToken ct = default)
    {
        try
        {
            db.AuditLogs.Add(new AuditLog
            {
                Id = Guid.NewGuid(),
                ActorId = actor.Id,
                ActorEmail = actor.Email,
                Action = action,
                EntityType = entityType,
                EntityId = entityId,
                OldValueJson = oldValue == null ? null : JsonSerializer.Serialize(oldValue),
                NewValueJson = newValue == null ? null : JsonSerializer.Serialize(newValue),
                IpAddress = ipAddress,
                CreatedAt = DateTime.UtcNow
            });
            await db.SaveChangesAsync(ct);
        }
        catch
        {
            // Audit log không được làm hỏng nghiệp vụ chính.
        }
    }

    public static string? ClientIp(HttpContext http)
        => http.Connection.RemoteIpAddress?.ToString();
}
