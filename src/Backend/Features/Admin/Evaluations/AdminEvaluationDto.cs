namespace DAFL.Backend.Features.Admin.Evaluations;

public record AdminEvaluationDto(
    Guid Id, Guid ProductId, string ProductName, Guid? UserId, string UserName,
    int Rating, string Comment, DateTime CreatedAt,
    bool IsHidden = false, string? AdminReply = null, DateTime? AdminRepliedAt = null, Guid? OrderId = null);
