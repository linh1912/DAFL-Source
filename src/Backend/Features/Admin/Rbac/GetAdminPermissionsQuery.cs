using DAFL.Backend.Common;
using DAFL.Backend.Infrastructure.Data;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Features.Admin.Rbac;

public record GetAdminPermissionsQuery(Guid CurrentAdminId, string? RoleFilter, string? Search)
    : IRequest<ApiResponse<AdminPermissionsOverviewDto>>;

public class GetAdminPermissionsQueryHandler : IRequestHandler<GetAdminPermissionsQuery, ApiResponse<AdminPermissionsOverviewDto>>
{
    private readonly AppDbContext _db;
    public GetAdminPermissionsQueryHandler(AppDbContext db) => _db = db;

    public async Task<ApiResponse<AdminPermissionsOverviewDto>> Handle(GetAdminPermissionsQuery request, CancellationToken ct)
    {
        var allUsers = await _db.Users.AsNoTracking()
            .OrderByDescending(u => u.Role == "SuperAdmin")
            .ThenByDescending(u => u.CreatedAt)
            .ToListAsync(ct);

        var superAdminCount = allUsers.Count(u => u.Role == "SuperAdmin");
        var customerCount = allUsers.Count(u => u.Role == "Customer");

        var roles = new List<AdminRoleDefinitionDto>
        {
            new(
                "SuperAdmin",
                "Quản trị viên hệ thống (SuperAdmin)",
                "Toàn quyền truy cập và vận hành khu vực quản trị DAFL Admin theo AdminGuard.RequireSuperAdminAsync.",
                superAdminCount,
                new List<string>
                {
                    "Xem Tổng quan & báo cáo doanh thu",
                    "Quản lý Đơn hàng, Trả hàng & Hoàn tiền",
                    "Quản lý Sản phẩm, Danh mục & Đánh giá",
                    "Quản lý Khuyến mãi & cấu hình Hội viên",
                    "Quản lý Khách hàng (xem hồ sơ, khóa/mở khóa tài khoản)",
                    "Quản lý Tài khoản, Phân quyền & xem Nhật ký hệ thống"
                }
            ),
            new(
                "Customer",
                "Khách hàng (Customer)",
                "Quyền mua sắm trên Website khách hàng; bị chặn hoàn toàn khi truy cập /api/admin/* (HTTP 403).",
                customerCount,
                new List<string>
                {
                    "Xem Trang chủ, Danh sách & Chi tiết sản phẩm",
                    "Quản lý Giỏ hàng, Đặt hàng & Thanh toán",
                    "Theo dõi Đơn hàng, Hủy đơn & Yêu cầu trả hàng",
                    "Quản lý Hồ sơ cá nhân, Địa chỉ, Điểm hội viên & Đánh giá"
                }
            )
        };

        var filtered = allUsers.AsEnumerable();
        if (!string.IsNullOrWhiteSpace(request.RoleFilter))
        {
            var rf = request.RoleFilter.Trim();
            filtered = filtered.Where(u => string.Equals(u.Role, rf, StringComparison.OrdinalIgnoreCase));
        }
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var s = request.Search.Trim().ToLowerInvariant();
            filtered = filtered.Where(u =>
                u.Email.ToLowerInvariant().Contains(s)
                || u.FullName.ToLowerInvariant().Contains(s)
                || (u.PhoneNumber != null && u.PhoneNumber.Contains(s)));
        }

        var accounts = filtered.Select(u => new AdminAccountRoleDto(
            u.Id, u.Email, u.FullName, u.PhoneNumber, u.Role, u.IsLocked, u.CreatedAt, u.LastLoginAt)).ToList();

        return ApiResponse<AdminPermissionsOverviewDto>.Ok(
            new AdminPermissionsOverviewDto(roles, accounts, request.CurrentAdminId));
    }
}
