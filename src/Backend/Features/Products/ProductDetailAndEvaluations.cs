using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using DAFL.Backend.Infrastructure.Hubs;
using System.Text.Json;
using MediatR;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Products;

public record EvaluationDto(
    Guid Id, Guid ProductId, string UserName, int Rating, string Comment, DateTime CreatedAt,
    string? AdminReply = null, DateTime? AdminRepliedAt = null);

public record ProductDetailDto(
    Guid Id,
    Guid CategoryId,
    string CategoryName,
    string Name,
    string Slug,
    string Description,
    decimal Price,
    decimal? OriginalPrice,
    int Stock,
    int AvailableStock,
    string ImageUrl,
    List<string> Images,
    double Rating,
    int ReviewCount,
    List<EvaluationDto> Evaluations,
    bool CanReview = false,
    string? ReviewEligibilityReason = null
);

// Query: Get Product Detail
public record GetProductDetailQuery(Guid ProductId, Guid? CurrentUserId = null) : IRequest<ApiResponse<ProductDetailDto>>;

public class GetProductDetailQueryHandler : IRequestHandler<GetProductDetailQuery, ApiResponse<ProductDetailDto>>
{
    private readonly AppDbContext _context;

    public GetProductDetailQueryHandler(AppDbContext context)
    {
        _context = context;
    }

    public async Task<ApiResponse<ProductDetailDto>> Handle(GetProductDetailQuery request, CancellationToken cancellationToken)
    {
        var product = await _context.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Evaluations)
            .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken);

        // CN-05 E1: sản phẩm không tồn tại HOẶC đã ngừng bán → coi như không tìm thấy (404 phía endpoint)
        if (product == null || !product.IsActive)
        {
            return ApiResponse<ProductDetailDto>.Fail("Không tìm thấy sản phẩm.");
        }

        var visibleEvals = product.Evaluations
            .Where(e => !e.IsHidden)
            .OrderByDescending(e => e.CreatedAt)
            .ToList();

        var evaluations = visibleEvals
            .Select(e => new EvaluationDto(e.Id, e.ProductId, e.UserName, e.Rating, e.Comment, e.CreatedAt, e.AdminReply, e.AdminRepliedAt))
            .ToList();

        var rating = visibleEvals.Count == 0 ? 0d : Math.Round(visibleEvals.Average(e => e.Rating), 1);
        var (canReview, reason, _) = await CheckReviewEligibilityAsync(_context, product.Id, request.CurrentUserId, cancellationToken);

        var dto = new ProductDetailDto(
            product.Id,
            product.CategoryId,
            product.Category?.Name ?? "Khác",
            product.Name,
            product.Slug,
            product.Description,
            product.Price,
            product.OriginalPrice,
            product.Stock,
            product.Stock - product.ReservedStock,
            product.ImageUrl,
            ParseImages(product.ImagesJson, product.ImageUrl),
            rating,
            visibleEvals.Count,
            evaluations,
            canReview,
            reason
        );

        return ApiResponse<ProductDetailDto>.Ok(dto);
    }

    public static async Task<(bool CanReview, string? Reason, Guid? NextEligibleOrderId)> CheckReviewEligibilityAsync(
        AppDbContext db, Guid productId, Guid? userId, CancellationToken ct)
    {
        if (!userId.HasValue)
            return (false, "Vui lòng đăng nhập và hoàn tất mua sản phẩm để gửi đánh giá.", null);

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId.Value, ct);
        if (user == null || user.IsLocked)
            return (false, "Tài khoản không hợp lệ hoặc đang bị khóa.", null);
        if (user.Role != "Customer")
            return (false, "Tài khoản quản trị không thể gửi đánh giá sản phẩm.", null);

        var eligibleOrderIds = await db.Orders
            .AsNoTracking()
            .Where(o => o.UserId == user.Id
                && (o.Status == OrderStatus.Delivered || o.Status == OrderStatus.Completed)
                && o.Items.Any(i => i.ProductId == productId))
            .OrderByDescending(o => o.CompletedAt ?? o.DeliveredAt ?? o.CreatedAt)
            .Select(o => o.Id)
            .ToListAsync(ct);

        if (eligibleOrderIds.Count == 0)
            return (false, "Chỉ khách hàng đã mua và nhận sản phẩm này mới có thể đánh giá.", null);

        var reviewedRows = await db.Evaluations
            .AsNoTracking()
            .Where(e => e.ProductId == productId && e.UserId == user.Id)
            .Select(e => e.OrderId)
            .ToListAsync(ct);

        var reviewedOrderIds = reviewedRows.Where(x => x.HasValue).Select(x => x!.Value).ToHashSet();
        var unlinkedReviewCount = reviewedRows.Count(x => !x.HasValue);
        var remainingOrderIds = eligibleOrderIds.Where(id => !reviewedOrderIds.Contains(id)).ToList();

        // Mỗi sản phẩm trong mỗi đơn hàng đã nhận/hoàn tất chỉ được đánh giá 1 lần.
        if (remainingOrderIds.Count <= unlinkedReviewCount)
            return (false, "Bạn đã đánh giá sản phẩm này cho đơn hàng đã mua.", null);

        return (true, null, remainingOrderIds[0]);
    }

    /// <summary>
    /// Danh sách ảnh của sản phẩm: ảnh đại diện luôn đứng đầu, bỏ ảnh trùng/rỗng; JSON hỏng hoặc trống thì chỉ còn ảnh đại diện.
    /// </summary>
    public static List<string> ParseImages(string? imagesJson, string mainImageUrl)
    {
        var images = new List<string>();
        if (!string.IsNullOrWhiteSpace(mainImageUrl)) images.Add(mainImageUrl);

        if (!string.IsNullOrWhiteSpace(imagesJson))
        {
            try
            {
                var extra = JsonSerializer.Deserialize<List<string>>(imagesJson) ?? new List<string>();
                images.AddRange(extra.Where(u => !string.IsNullOrWhiteSpace(u) && !images.Contains(u)));
            }
            catch (JsonException)
            {
                // ImagesJson sai định dạng: bỏ qua, vẫn hiển thị ảnh đại diện
            }
        }

        return images.Distinct().ToList();
    }
}

// Command: Add Evaluation (Product Review)
public record AddEvaluationCommand(Guid ProductId, Guid? UserId, string UserName, int Rating, string Comment) 
    : IRequest<ApiResponse<EvaluationDto>>;

public class AddEvaluationCommandHandler : IRequestHandler<AddEvaluationCommand, ApiResponse<EvaluationDto>>
{
    private readonly AppDbContext _context;
    private readonly IHubContext<NotificationHub, INotificationClient> _hubContext;

    public AddEvaluationCommandHandler(AppDbContext context, IHubContext<NotificationHub, INotificationClient> hubContext)
    {
        _context = context;
        _hubContext = hubContext;
    }

    public async Task<ApiResponse<EvaluationDto>> Handle(AddEvaluationCommand request, CancellationToken cancellationToken)
    {
        if (!request.UserId.HasValue)
            return ApiResponse<EvaluationDto>.Fail("Vui lòng đăng nhập để gửi đánh giá sản phẩm.");
        if (request.Rating < 1 || request.Rating > 5)
            return ApiResponse<EvaluationDto>.Fail("Đánh giá phải từ 1 đến 5 sao.");
        if (string.IsNullOrWhiteSpace(request.Comment))
            return ApiResponse<EvaluationDto>.Fail("Vui lòng nhập nội dung đánh giá.");
        if (request.Comment.Trim().Length > 1000)
            return ApiResponse<EvaluationDto>.Fail("Nội dung đánh giá tối đa 1000 ký tự.");

        var product = await _context.Products
            .Include(p => p.Evaluations)
            .FirstOrDefaultAsync(p => p.Id == request.ProductId, cancellationToken);

        if (product == null || !product.IsActive || product.IsDeleted)
            return ApiResponse<EvaluationDto>.Fail("Không tìm thấy sản phẩm.");

        var (canReview, reason, nextOrderId) = await GetProductDetailQueryHandler.CheckReviewEligibilityAsync(
            _context, product.Id, request.UserId, cancellationToken);
        if (!canReview || !nextOrderId.HasValue)
            return ApiResponse<EvaluationDto>.Fail(reason ?? "Bạn chưa đủ điều kiện đánh giá sản phẩm này.");

        var user = await _context.Users.AsNoTracking().FirstAsync(u => u.Id == request.UserId.Value, cancellationToken);

        var evaluation = new Evaluation
        {
            Id = Guid.NewGuid(),
            ProductId = product.Id,
            UserId = user.Id,
            OrderId = nextOrderId.Value,
            UserName = !string.IsNullOrWhiteSpace(user.FullName)
                ? user.FullName.Trim()
                : (string.IsNullOrWhiteSpace(request.UserName) ? "Khách hàng DAFL" : request.UserName.Trim()),
            Rating = request.Rating,
            Comment = request.Comment.Trim(),
            IsHidden = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.Evaluations.Add(evaluation);
        product.Evaluations.Add(evaluation);
        var visible = product.Evaluations.Where(e => !e.IsHidden).ToList();
        product.ReviewCount = visible.Count;
        product.Rating = visible.Count == 0 ? 0 : Math.Round(visible.Average(e => e.Rating), 1);

        await _context.SaveChangesAsync(cancellationToken);

        // Real-time notification via SignalR
        var notif = new
        {
            Title = "Đánh giá mới",
            Message = $"{evaluation.UserName} vừa đánh giá {evaluation.Rating}⭐ cho '{product.Name}': \"{evaluation.Comment}\"",
            Type = "System",
            CreatedAt = DateTime.UtcNow
        };
        await _hubContext.Clients.All.ReceiveNotification(notif);

        var dto = new EvaluationDto(evaluation.Id, evaluation.ProductId, evaluation.UserName, evaluation.Rating, evaluation.Comment, evaluation.CreatedAt);
        return ApiResponse<EvaluationDto>.Ok(dto, "Cảm ơn bạn đã gửi đánh giá cho sản phẩm!");
    }
}
