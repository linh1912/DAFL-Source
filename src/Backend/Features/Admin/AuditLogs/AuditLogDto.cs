namespace DAFL.Backend.Features.Admin.AuditLogs;

public record AuditLogDto(Guid Id, string ActorEmail, string Action, string? EntityType, string? EntityId,
    string? OldValueJson, string? NewValueJson, string? IpAddress, DateTime CreatedAt);
