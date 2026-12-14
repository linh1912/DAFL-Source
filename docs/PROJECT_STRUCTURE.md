# Cấu Trúc Mã Nguồn Dự Án DAFL-Source

Tài liệu này giải thích chi tiết cấu trúc thư mục sau khi dọn dẹp các phần CI/test dư thừa và tái cấu trúc theo **từng luồng nghiệp vụ / tính năng** cho cả **Frontend (FE)**, **Admin**, **Shared**, **Backend (BE)**, **API Gateway**, **Database** và **Unit Tests** trong repo `DAFL-Source`.

---

## 1. Tổng quan kiến trúc & Mô hình 2 Repo

Hệ thống DAFL được tách làm **2 repo độc lập**:

| Repo | Vai trò | Thành phần bên trong |
|---|---|---|
| **`DAFL-Source`** *(repo này)* | **Mã nguồn ứng dụng Web (SUT)** + Unit Tests nội bộ của dev | Website khách hàng (`src/Frontend`), Trang quản trị (`src/Admin`), Code dùng chung (`src/Shared`), Backend API (`src/Backend`), Gateway (`src/Gateway`), Unit Tests (`src/Backend.Tests`, `*/src/test`), SQL (`database/`), Docker (`docker-compose.yml`) |
| **`DAFL_DO_AN_TOT_NGHIEP`** *(repo riêng)* | **Tầng kiểm thử hộp đen & CI/CD** | Automation Selenium (`automation/`), Load Test JMeter (`performance/`), Quality Gate (`quality-gate/`), Jenkins (`ci/`, `Jenkinsfile*`) |

> **Các thành phần đã loại bỏ khỏi `DAFL-Source`:** `tests/`, `ci/`, `.docs/`, `Jenkinsfile`, `ci_cd_implementation_guide.md` (toàn bộ phần kiểm thử hệ thống & CI/CD nằm ở repo riêng; unit test nội bộ vẫn được giữ nguyên).

### 6 Container trong `docker-compose.yml`

| Service / Container | Cổng | Công nghệ | Chức năng chính |
|---|---|---|---|
| **`frontend`** (`dafl-frontend`) | `3000` → `80` | React 18 + Vite + TS (Nginx) | Website bán hàng cho khách; Nginx proxy `/api/`, `/uploads/`, `/hubs/` về `backend:8080` |
| **`admin`** (`dafl-admin`) | `3001` → `80` | React 18 + Vite + TS + Recharts (Nginx) | Trang quản trị Admin; chạy cổng riêng, **không đi qua Gateway** vì lý do bảo mật |
| **`backend`** (`dafl-backend`) | `5000` → `8080` | .NET 8 Web API (Vertical Slice + MediatR + EF Core) | Toàn bộ API nghiệp vụ cho cả Shop và Admin, JWT, RBAC, SignalR, PayOS, Kafka |
| **`gateway`** (`dafl-gateway`) | `8080` → `8080` | .NET 8 + YARP Reverse Proxy | Điểm vào chung cho Shop + Backend API (`/api`, `/uploads`, `/health`, `/swagger`, `/`) |
| **`postgres`** (`dafl-postgres`) | `5432` | PostgreSQL 16 Alpine | Cơ sở dữ liệu chính (`dafl_db`) |
| **`kafka`** (`dafl-kafka`) | `9092` | Apache Kafka 3.7 (KRaft) | Hàng đợi sự kiện bất đồng bộ (đơn hàng, thông báo) |

### Sơ đồ luồng kết nối

```mermaid
flowchart LR
    Customer["Khách hàng (Browser)"] -->|":8080 (qua Gateway)"| Gateway["dafl-gateway (YARP :8080)"]
    Customer -->|":3000 (trực tiếp)"| Shop["dafl-frontend (Nginx :80)"]
    AdminUser["Quản trị viên (Browser)"] -->|":3001 (riêng, không qua Gateway)"| Admin["dafl-admin (Nginx :80)"]

    Gateway -->|"/"| Shop
    Gateway -->|"/api, /uploads, /health, /swagger"| Backend["dafl-backend (.NET 8 :8080)"]
    Shop -->|"Nginx proxy /api, /uploads, /hubs"| Backend
    Admin -->|"Nginx proxy /api, /uploads, /hubs"| Backend

    Backend --> Postgres[("dafl-postgres (:5432)")]
    Backend <-->|"Producer / Consumer"| Kafka["dafl-kafka (:9092)"]
```

---

## 2. Cấu trúc thư mục gốc `DAFL-Source/`

```text
DAFL-Source/
├── database/                   # File SQL backup & migration database PostgreSQL
├── docs/                       # Tài liệu đặc tả (srs.md) & cấu trúc dự án (PROJECT_STRUCTURE.md)
├── src/                        # Toàn bộ mã nguồn FE + Admin + Shared + BE + Gateway + Unit Tests
│   ├── Admin/                  # [FE] Trang quản trị Admin (React + Vite, :3001)
│   ├── Frontend/               # [FE] Website khách hàng (React + Vite, :3000)
│   ├── Shared/                 # [FE] Code TypeScript dùng chung cho cả Frontend & Admin
│   ├── Backend/                # [BE] Backend API (.NET 8, :5000)
│   ├── Backend.Tests/          # [Unit Test BE] xUnit tests cho Backend
│   ├── Gateway/                # [Gateway] YARP Reverse Proxy (.NET 8, :8080)
│   ├── package.json            # Cấu hình npm workspaces (Frontend, Admin, Shared)
│   ├── package-lock.json       # Lockfile npm dùng chung cho cả 3 workspace FE
│   └── .dockerignore           # Loại trừ node_modules/dist khi build Docker image FE/Admin
├── .env                        # Biến môi trường thực tế đang dùng trên máy (không commit)
├── .env.example                # File mẫu cấu hình biến môi trường (DB, JWT, SMTP, OAuth, PayOS)
├── .gitignore                  # Quy tắc bỏ qua file build/env/cache khi git commit
├── DAFL.sln / DAFL.slnx        # Solution .NET gồm Backend, Backend.Tests và Gateway
├── docker-compose.yml          # Định nghĩa chạy 6 container của hệ thống
├── package.json                # Script proxy ở thư mục gốc cho Frontend
└── README.md                   # Hướng dẫn tổng quan, tài khoản mặc định và cách chạy Docker
```

> **Lưu ý về npm workspaces (`src/package.json`):**  
> Thư mục `src/` đóng vai trò workspace gốc cho 3 package: `Frontend` (`dafl-frontend`), `Admin` (`dafl-admin`) và `Shared` (`dafl-shared`). Trong `docker-compose.yml`, cả `frontend` và `admin` đều đặt `build.context: ./src` để container build đọc được `src/Shared`.

---

## 3. Chi tiết Frontend — Website khách hàng (`src/Frontend/`)

Website bán hàng mỹ phẩm chạy ở cổng `:3000` (hoặc qua Gateway `:8080`). Mã nguồn trong `src/Frontend/src/` được tách theo **7 luồng nghiệp vụ** trong `features/` cùng lớp bố cục/hook/tiện ích dùng chung.

### 3.1. File cấu hình & Khởi chạy

| Đường dẫn | Vai trò |
|---|---|
| `src/Frontend/Dockerfile` & `nginx.conf` | Build Vite + serve bằng Nginx Alpine, fallback SPA & proxy `/api/`, `/uploads/`, `/hubs/` |
| `src/Frontend/package.json` | Dependencies (`react`, `react-router-dom`, `@microsoft/signalr`, `lucide-react`) & scripts |
| `src/Frontend/vite.config.ts` & `tsconfig.json` | Cấu hình Vite `:3000`, Vitest (`jsdom`), TypeScript (exclude `src/test` khi build) |
| `src/Frontend/index.html` & `public/` | HTML gốc, favicon và bộ ảnh mẫu `images/products/` |

### 3.2. Cây thư mục `src/Frontend/src/`

```text
src/Frontend/src/
├── App.tsx                             # Điều phối state/luồng chính, SignalR & khai báo <Routes>
├── main.tsx                            # Entry point mount React + BrowserRouter
├── index.css & styles/luxury-dafl.css  # Stylesheet chính của Shop
├── mockData.ts                         # Dữ liệu fallback khi offline
├── vite-env.d.ts                       # Kiểu môi trường Vite
├── layouts/
│   └── ShopLayout.tsx                  # Khung trang Shop (Toast + Header + nội dung route + Footer + NotificationsModal)
├── hooks/
│   ├── useTheme.ts                     # Quản lý theme sáng/tối (dafl_theme)
│   └── useToast.ts                     # Quản lý toast thông báo nhanh
├── components/common/
│   ├── Header.tsx                      # Thanh điều hướng, tìm kiếm, giỏ hàng, chuông thông báo, menu tài khoản
│   ├── SiteFooter.tsx                  # Chân trang & form đăng ký bản tin
│   ├── BrandAndPromoPages.tsx          # Trang Khuyến mãi (/promotions) & Về DAFL (/about)
│   ├── NotFoundPage.tsx                # Trang 404 (route *)
│   └── ToastAlertBanner.tsx            # Component hiển thị toast nổi
├── data/
│   ├── vietnam-provinces.json          # Dữ liệu Tỉnh/Huyện/Xã
│   └── vietnamProvinces.ts             # Helper đọc/lọc địa giới hành chính Việt Nam
├── utils/
│   ├── formatters.ts                   # Định dạng tiền VNĐ, thời gian
│   ├── images.ts                       # Xử lý URL ảnh & placeholder
│   ├── shops.ts                        # Thông tin shop & tính thời gian hiển thị (timeAgoVi)
│   └── socialAuth.ts                   # Tích hợp Google / Facebook OAuth
└── features/
    ├── auth/                           # Luồng Đăng nhập / Đăng ký / Hồ sơ / Đổi MK / Sổ địa chỉ
    │   ├── api/authApi.ts
    │   ├── components/AddressBook.tsx
    │   ├── pages/{AuthPage.tsx, ProfilePage.tsx}
    │   └── types/auth.types.ts
    ├── products/                       # Luồng Trang chủ / Danh mục / Chi tiết SP / Đánh giá
    │   ├── api/productsApi.ts
    │   ├── components/{CatalogSection.tsx, CategoryFilter.tsx, ProductCard.tsx, ProductGallery.tsx, ReviewForm.tsx}
    │   ├── pages/{HomePage.tsx, ProductsPage.tsx, ProductDetailPage.tsx}
    │   ├── types/products.types.ts
    │   └── utils/productDetailHelper.ts
    ├── cart/                           # Luồng Giỏ hàng / Voucher / Quy đổi điểm
    │   ├── api/cartApi.ts
    │   ├── components/{CartDrawer.tsx, CartItemRow.tsx, UsePointsSection.tsx, VoucherSection.tsx}
    │   ├── pages/CartPage.tsx
    │   └── types/cart.types.ts
    ├── checkout/                       # Luồng Đặt hàng / Thanh toán PayOS & Mock PayOS
    │   ├── api/checkoutApi.ts
    │   ├── components/{CheckoutForm.tsx, PayOSGatewayView.tsx}
    │   ├── pages/{MockPayOSStandalonePage.tsx, PaymentSuccessPage.tsx, PayOSPaymentPage.tsx}
    │   └── types/checkout.types.ts
    ├── orders/                         # Luồng Lịch sử đơn / Chi tiết / Hủy đơn / Xác nhận nhận / Trả hàng
    │   ├── api/ordersApi.ts
    │   ├── components/{CancelOrderModal.tsx, OrderDetailCard.tsx, ReturnOrderModal.tsx}
    │   ├── pages/OrdersPage.tsx
    │   └── types/orders.types.ts
    ├── membership/                     # Luồng Điểm thưởng & Hạng hội viên
    │   ├── api/membershipApi.ts
    │   ├── pages/MembershipPage.tsx
    │   └── types/membership.types.ts
    └── notifications/                  # Luồng Thông báo khách hàng
        ├── api/notificationsApi.ts
        ├── components/NotificationsModal.tsx
        └── types/notifications.types.ts
```

### 3.3. Unit Tests của Shop (`src/Frontend/src/test/`)

Gồm `setup.ts` và bộ Vitest + React Testing Library (`npm run test:web` chạy 14 file shop):
`AppRoutes.test.tsx`, `AuthModal.test.tsx`, `CartDrawer.test.tsx`, `CheckoutForm.test.tsx`, `CnFlows.test.tsx`, `MembershipPage.test.tsx`, `NewsletterFooter.test.tsx`, `PayOSGatewayView.test.tsx`, `ProductCard.test.tsx`, `ProductGallery.test.tsx`, `ReviewForm.test.tsx`, `SearchAndFilter.test.tsx`, `SocialLogin.test.tsx`, `UsePointsSection.test.tsx` (kèm `AdminOnlyMode.test.tsx`, `AdminPage.test.tsx` được exclude khỏi `test:web`).

---

## 4. Chi tiết Frontend — Trang quản trị Admin (`src/Admin/`)

Ứng dụng quản trị độc lập chạy ở cổng `:3001` (không đi qua Gateway). Toàn bộ các file gom chung trước đây trong `components/admin/` đã được tách thành **12 luồng trong `features/`** + khung layout, guard, hook, UI chung.

### 4.1. Cấu hình & Entry

| Đường dẫn | Vai trò |
|---|---|
| `src/Admin/Dockerfile` & `nginx.conf` | Build Nginx phục vụ SPA Admin và proxy `/api/`, `/uploads/`, `/hubs/` → `backend:8080` |
| `src/Admin/package.json`, `vite.config.ts`, `tsconfig.json` | Dependencies (`react`, `react-router-dom`, `recharts`, `lucide-react`) & cấu hình cổng `3001` / Vitest |
| `src/Admin/src/main.tsx` & `index.css` | Entry point của app Admin |
| `src/Admin/src/App.tsx` | Khai báo toàn bộ routes Admin (`/login`, `/admin`, `/orders/:code`, `/products/*`, `/promotions/*`, `/categories/*`, `/customers/*`, `/returns/:code`, `/reviews/:id`, `/roles/*`, `/staff`, `/profile`) |

### 4.2. Cây thư mục `src/Admin/src/`

```text
src/Admin/src/
├── layouts/
│   ├── AdminLayout.tsx                 # Wrapper lấy route param & bảo vệ quyền truy cập
│   └── AdminShell.tsx                  # Khung sidebar dropdown, topbar tài khoản, tiêu đề trang & toast
├── guards/
│   └── adminPermissionGuard.ts         # Hàm chuẩn hóa & kiểm tra quyền RBAC (canView/Detail/Add/Edit/Delete)
├── hooks/
│   └── useAdminPermissions.ts          # Hook tải & đồng bộ ma trận quyền của tài khoản đang đăng nhập
├── styles/
│   ├── design-tokens.css               # Design tokens (màu sắc, spacing, radius, font)
│   └── admin-layout.css                # CSS bố cục sidebar, bảng, thẻ KPI, nút thao tác
├── utils/
│   ├── adminFormatters.ts              # Format tiền/ngày/trạng thái hiển thị Admin
│   ├── adminTypes.ts                   # Kiểu dữ liệu Admin dùng nội bộ
│   ├── formUtils.ts                    # Helper validate form & build thông báo lỗi chuẩn tiếng Việt
│   ├── messages.vi.ts                  # Tập trung thông báo UI Admin bằng tiếng Việt
│   └── notify.ts                       # Bus phát toast thông báo toàn cục trong Admin
├── components/common/                  # UI primitives dùng chung (Badge, Pagination, EmptyState, EntityBreadcrumb,
│                                       # PageToolbar, ConfirmDialog, Toast, FormShell, FormControls, AdminFormHelpers, AdminUiPrimitives)
└── features/                           # 12 luồng nghiệp vụ tách riêng theo menu Admin
    ├── auth/                           # Đăng nhập Admin & Hồ sơ / Đổi MK (AdminLoginPage.tsx, AdminProfilePage.tsx, adminAuthApi.ts)
    ├── dashboard/                      # Tổng quan KPI, biểu đồ Recharts, cảnh báo tồn kho (DashboardPage.tsx, dashboardHelpers.ts, dashboard.css)
    ├── orders/                         # Danh sách & chi tiết đơn hàng, đổi trạng thái, vận đơn (OrdersListPage.tsx, OrderDetailPage.tsx, adminOrdersApi.ts, order-detail.css)
    ├── returns/                        # Yêu cầu trả hàng & ghi nhận hoàn tiền (ReturnsListPage.tsx, ReturnDetailPage.tsx, adminReturnsApi.ts)
    ├── promotions/                     # Chương trình khuyến mãi & lịch sử dùng (PromotionsListPage.tsx, PromoDetailPage.tsx, PromoUsagesPage.tsx, PromoForm.tsx, adminPromotionsApi.ts, promo-value.css)
    ├── products/                       # Quản lý sản phẩm & upload ảnh (ProductsListPage.tsx, ProductDetailPage.tsx, ProductForm.tsx, adminProductsApi.ts, product-form.css)
    ├── categories/                     # Quản lý danh mục mỹ phẩm (CategoriesListPage.tsx, CategoryForm.tsx, adminCategoriesApi.ts)
    ├── evaluations/                    # Quản lý, phản hồi & ẩn/hiện đánh giá (EvaluationsListPage.tsx, ReviewDetailPage.tsx, adminEvaluationsApi.ts)
    ├── customers/                      # Danh sách, sửa & khóa/mở khóa khách hàng (CustomersListPage.tsx, CustomerForm.tsx, adminCustomersApi.ts)
    ├── membership/                     # Cấu hình hạng hội viên & điều chỉnh điểm (MembershipAdminPage.tsx, adminMembershipApi.ts)
    ├── rbac/                           # Vai trò AdminRoles & tài khoản Staff (RolesListPage.tsx, RoleFormPage.tsx, AdminUsersPage.tsx, rbac.types.ts, adminRbacApi.ts)
    └── audit-logs/                     # Nhật ký thao tác hệ thống (AuditLogsPage.tsx, adminAuditLogsApi.ts)
```

### 4.3. Unit Tests của Admin (`src/Admin/src/test/`)

Gồm `setup.ts` và 9 file Vitest:
`AdminApp.test.tsx`, `AdminDashboard.test.tsx`, `AdminDot17.test.tsx`, `AdminDot18.test.tsx`, `AdminDot26.test.tsx`, `AdminPage.test.tsx`, `AdminRbacStaff.test.tsx`, `AdminReviews.test.tsx`, `OrderDetailPage.test.tsx`.

---

## 5. Chi tiết Code FE dùng chung (`src/Shared/`)

| Đường dẫn | Vai trò |
|---|---|
| `src/Shared/package.json` | Khai báo workspace package `dafl-shared` |
| `src/Shared/types.ts` | Toàn bộ TypeScript interfaces/types dùng chung (`User`, `Product`, `Category`, `OrderHistory`, `Voucher`, `AdminRole`, `ApiResponse<T>`...) |
| `src/Shared/utils/api.ts` | Wrapper `apiFetch` / `apiJson` (JWT `localStorage`, bắt `401`, `newIdempotencyKey()`) |
| `src/Shared/components/auth/AuthModal.tsx` | Modal đăng nhập / đăng ký / quên mật khẩu (hỗ trợ `adminOnly` cho Admin) |
| `src/Shared/styles/auth.css` | CSS cho `AuthModal` |

---

## 6. Chi tiết Backend API (`src/Backend/`)

Backend viết bằng **.NET 8** theo kiến trúc **Vertical Slice Architecture** kết hợp **MediatR** (CQRS), **FluentValidation**, **Entity Framework Core** (PostgreSQL) và **SignalR**. Các file Admin gộp lớn trước đây (`AdminGuard.cs`, `AdminFeatures.cs`, `AdminOrderFeatures.cs`, `AdminPromotionFeatures.cs`, `AdminRbacFeatures.cs`, `AdminEvaluationFeatures.cs`) đã được tách thành từng thư mục theo **từng thao tác nghiệp vụ** và tách hạ tầng bảo mật/audit/state machine ra `Common/` & `Infrastructure/`.

### 6.1. File gốc, Bảo mật, State Machine & Hạ tầng dùng chung

| Đường dẫn | Vai trò |
|---|---|
| `src/Backend/Program.cs` | Cấu hình DI, CORS, JWT, Swagger, EF Core PostgreSQL, seed DB & đăng ký toàn bộ Minimal API endpoints + `/hubs/notifications` |
| `src/Backend/Backend.csproj`, `appsettings.json`, `Dockerfile` | Project file, cấu hình môi trường & Dockerfile |
| `src/Backend/Common/ApiResponse.cs` | Chuẩn hóa response JSON `{ success, message, data }` |
| `src/Backend/Common/Behaviors/{ValidationBehavior.cs, CachingBehavior.cs}` | Pipeline MediatR cho FluentValidation & cache query |
| `src/Backend/Common/Security/AdminGuard.cs` | Xác thực JWT, `TokenVersion`, trạng thái khóa tài khoản & kiểm tra quyền RBAC cho `/api/admin/*` |
| `src/Backend/Common/Domain/OrderStateMachine.cs` | Máy trạng thái đơn hàng & quy tắc chuyển trạng thái hợp lệ |
| `src/Backend/Infrastructure/Audit/AuditLogWriter.cs` | Ghi nhật ký thao tác quản trị (`AuditLogs`) kèm địa chỉ IP client |

### 6.2. Các module nghiệp vụ (`src/Backend/Features/`)

| Nhóm / Thư mục | Các file bên trong | Vai trò nghiệp vụ |
|---|---|---|
| **`Admin/Dashboard/`** | `AdminDashboardDtos.cs`, `GetAdminDashboardQuery.cs`, `GetRevenueReportQuery.cs` | KPI tổng hợp & báo cáo doanh thu theo kỳ |
| **`Admin/Products/`** | `AdminProductDtos.cs`, `ListAdminProductsQuery.cs`, `CreateProductCommand.cs`, `UpdateProductCommand.cs`, `DeleteProductCommand.cs` | Quản lý danh sách, thêm/sửa/xóa sản phẩm & upload ảnh |
| **`Admin/Categories/`** | `AdminCategoryDtos.cs`, `CreateCategoryCommand.cs`, `UpdateCategoryCommand.cs`, `DeleteCategoryCommand.cs` | Thêm/sửa/xóa danh mục |
| **`Admin/Orders/`** | `AdminOrderDtos.cs`, `ListAdminOrdersQuery.cs`, `GetAdminOrderDetailQuery.cs`, `ChangeOrderStatusCommand.cs`, `AdminCancelOrderCommand.cs` | Quản lý đơn hàng, đổi trạng thái theo `OrderStateMachine`, hủy đơn |
| **`Admin/Returns/`** | `ResolveReturnRequestCommand.cs`, `RecordRefundCommand.cs` | Duyệt/từ chối yêu cầu trả hàng & ghi nhận hoàn tiền |
| **`Admin/Promotions/`** | `AdminPromotionDtos.cs`, `ListPromotionsQuery.cs`, `ListPromotionUsageQuery.cs`, `CreatePromotionCommand.cs`, `UpdatePromotionCommand.cs`, `ActivatePromotionCommand.cs`, `DisablePromotionCommand.cs`, `DeletePromotionCommand.cs` | CRUD khuyến mãi, bật/tắt trạng thái & thống kê lượt dùng |
| **`Admin/Customers/`** | `AdminCustomerDto.cs`, `ListCustomersQuery.cs`, `LockCustomerCommand.cs`, `UnlockCustomerCommand.cs` | Tra cứu, khóa/mở khóa tài khoản khách hàng |
| **`Admin/Membership/`** | `MembershipConfigDto.cs`, `GetMembershipConfigQuery.cs`, `UpdateMembershipConfigCommand.cs`, `AdjustPointsCommand.cs` | Cấu hình hạng thành viên & cộng/trừ điểm thủ công |
| **`Admin/Evaluations/`** | `AdminEvaluationDto.cs`, `ListEvaluationsQuery.cs`, `ReplyEvaluationCommand.cs`, `SetEvaluationVisibilityCommand.cs`, `DeleteEvaluationCommand.cs` | Xem, phản hồi, ẩn/hiện & xóa đánh giá |
| **`Admin/Rbac/`** | `AdminRbacCatalog.cs`, `AdminRbacDtos.cs`, `GetAdminPermissionsQuery.cs`, `ListAdminRolesQuery.cs`, `CreateAdminRoleCommand.cs`, `UpdateAdminRoleCommand.cs`, `DeleteAdminRoleCommand.cs`, `ListAdminUsersQuery.cs`, `CreateAdminUserCommand.cs`, `UpdateAdminUserCommand.cs`, `UpdateAccountRoleCommand.cs` | Catalog quyền RBAC, quản lý vai trò & tài khoản quản trị (`SuperAdmin` / `AdminStaff`) |
| **`Admin/AuditLogs/`** | `AuditLogDto.cs`, `ListAuditLogQuery.cs` | Tra cứu nhật ký hệ thống |
| **`Addresses/`** | `AddressFeatures.cs` | CRUD sổ địa chỉ giao hàng & đặt mặc định |
| **`Auth/`** | `AuthCommands.cs`, `ForgotPasswordFeatures.cs`, `SocialAuthCommands.cs`, `ProfileCommands.cs`, `NotificationFeatures.cs` | Đăng ký, đăng nhập, quên/đổi MK, OAuth, hồ sơ & thông báo |
| **`Cart/`** | `CartFeatures.cs` | Giỏ hàng server & gộp giỏ khách khi đăng nhập |
| **`Categories/`** | `GetCategories/GetCategoriesQuery.cs` | Danh sách danh mục cho Shop |
| **`Membership/`** | `MembershipFeatures.cs`, `MembershipService.cs` | Hạng thành viên, tích điểm & quy đổi điểm |
| **`Orders/`** | `Checkout/CheckoutCommand.cs`, `CancelOrder/CancelOrderCommand.cs`, `GetOrderHistory/GetOrderHistoryQuery.cs`, `GetOrderDetail/GetOrderDetailQuery.cs`, `OrderActions.cs`, `OrderCompletion.cs`, `ReservationCleanupWorker.cs` | Đặt hàng (COD/PayOS + Idempotency), hủy đơn, xác nhận đã nhận, trả hàng & dọn đơn quá hạn |
| **`Payments/`** | `GetPaymentStatus/GetPaymentStatusQuery.cs`, `PayOSWebhook/PayOSWebhookCommand.cs` | Kiểm tra thanh toán & webhook PayOS |
| **`Products/`** | `ListProducts/ListProductsQuery.cs`, `ProductDetailAndEvaluations.cs` | Tìm kiếm/lọc/sắp xếp/phân trang sản phẩm, chi tiết SP & gửi đánh giá |
| **`Promotions/` & `Vouchers/`** | `PromotionFeatures.cs`, `PromotionValidation.cs`, `VoucherFeatures.cs` | Danh sách khuyến mãi & kiểm tra/áp mã voucher |

### 6.3. Lớp hạ tầng (`src/Backend/Infrastructure/`)

- `Audit/AuditLogWriter.cs`: Ghi nhận `AuditLog` cho thao tác quản trị.
- `Auth/{JwtService.cs, ExternalAuthVerifier.cs}`: Sinh/đọc JWT & xác minh Google/Facebook token.
- `Caching/{ICacheService.cs, ResilientCacheService.cs}`: Giao diện cache fallback an toàn.
- `Data/{AppDbContext.cs, ExtendedSchemaSync.cs, DbInitializer.cs}`: EF Core DbContext, đồng bộ schema & seed dữ liệu mẫu.
- `Email/SmtpEmailSender.cs`: Gửi email đặt lại mật khẩu qua SMTP.
- `Hubs/NotificationHub.cs`: SignalR Hub đẩy thông báo real-time.
- `Messaging/{IKafkaProducer.cs, KafkaProducer.cs, KafkaConsumerWorker.cs}`: Producer/Consumer sự kiện Kafka.
- `Payments/PayOSService.cs`: Tích hợp tạo link thanh toán & xác thực webhook PayOS.

---

## 7. Chi tiết Backend Unit Tests (`src/Backend.Tests/`)

Project xUnit + Moq + FluentAssertions + EF Core InMemory (`TestDbContextFactory.cs`) kiểm thử độc lập từng module trong `Common/`, `Infrastructure/Auth/`, và `Features/{Addresses,Auth,Cart,Categories,Orders,Payments,Products,Vouchers}/`.

---

## 8. Chi tiết API Gateway (`src/Gateway/`)

Reverse proxy **YARP (.NET 8)** ở cổng `:8080` điều phối `/api/{**catch-all}`, `/uploads/{**catch-all}`, `/health`, `/swagger/{**catch-all}` về `backend` và `/{**catch-all}` về `frontend` (chặn route Admin khỏi Gateway).

---

## 9. Database (`database/`) & Tài liệu (`docs/`)

- `database/`: `dafl_db_updated.sql`, `dafl_db_backup_before_fix.sql`, `migration_admin_rbac.sql`, `migration_categories_iconurl.sql`.
- `docs/`: `srs.md`, `PROJECT_STRUCTURE.md` (tài liệu này).

---

## 10. Bảng tra cứu nhanh: "Muốn sửa tính năng X thì mở file nào?"

| Tính năng | File Frontend (Shop / Admin / Shared) | File Backend (`src/Backend/`) |
|---|---|---|
| **Đăng nhập / Đăng ký / Quên MK** | `Shared/components/auth/AuthModal.tsx`, `Frontend/src/features/auth/{pages/AuthPage.tsx,api/authApi.ts}`, `Admin/src/features/auth/pages/AdminLoginPage.tsx` | `Features/Auth/{AuthCommands.cs,ForgotPasswordFeatures.cs,SocialAuthCommands.cs}`, `Infrastructure/Auth/JwtService.cs` |
| **Trang chủ, Danh mục & Lọc SP** | `Frontend/src/features/products/{pages/HomePage.tsx,pages/ProductsPage.tsx,components/CatalogSection.tsx,components/CategoryFilter.tsx,components/ProductCard.tsx}` | `Features/Products/ListProducts/ListProductsQuery.cs`, `Features/Categories/GetCategories/GetCategoriesQuery.cs` |
| **Chi tiết SP & Đánh giá** | `Frontend/src/features/products/{pages/ProductDetailPage.tsx,components/ProductGallery.tsx,components/ReviewForm.tsx,utils/productDetailHelper.ts}` | `Features/Products/ProductDetailAndEvaluations.cs` |
| **Giỏ hàng & Voucher** | `Frontend/src/features/cart/{pages/CartPage.tsx,components/CartDrawer.tsx,components/CartItemRow.tsx,components/VoucherSection.tsx,components/UsePointsSection.tsx,api/cartApi.ts}` | `Features/Cart/CartFeatures.cs`, `Features/Vouchers/VoucherFeatures.cs` |
| **Đặt hàng & Thanh toán PayOS** | `Frontend/src/features/checkout/{components/CheckoutForm.tsx,components/PayOSGatewayView.tsx,pages/PayOSPaymentPage.tsx,pages/MockPayOSStandalonePage.tsx,api/checkoutApi.ts}` | `Features/Orders/Checkout/CheckoutCommand.cs`, `Features/Payments/{GetPaymentStatus/,PayOSWebhook/}`, `Infrastructure/Payments/PayOSService.cs` |
| **Lịch sử đơn, Hủy, Trả hàng** | `Frontend/src/features/orders/{pages/OrdersPage.tsx,components/OrderDetailCard.tsx,components/CancelOrderModal.tsx,components/ReturnOrderModal.tsx,api/ordersApi.ts}` | `Features/Orders/{GetOrderHistory/,GetOrderDetail/,CancelOrder/,OrderActions.cs,OrderCompletion.cs}` |
| **Hội viên & Sổ địa chỉ** | `Frontend/src/features/membership/pages/MembershipPage.tsx`, `Frontend/src/features/auth/components/AddressBook.tsx` | `Features/Membership/{MembershipFeatures.cs,MembershipService.cs}`, `Features/Addresses/AddressFeatures.cs` |
| **Thông báo real-time** | `Frontend/src/features/notifications/components/NotificationsModal.tsx`, `Frontend/src/App.tsx` | `Features/Auth/NotificationFeatures.cs`, `Infrastructure/Hubs/NotificationHub.cs` |
| **Admin — Dashboard** | `Admin/src/features/dashboard/{pages/DashboardPage.tsx,utils/dashboardHelpers.ts,styles/dashboard.css}` | `Features/Admin/Dashboard/` |
| **Admin — Đơn hàng & Trả hàng** | `Admin/src/features/orders/{pages/OrdersListPage.tsx,pages/OrderDetailPage.tsx,api/adminOrdersApi.ts}`, `Admin/src/features/returns/{pages/ReturnsListPage.tsx,pages/ReturnDetailPage.tsx,api/adminReturnsApi.ts}` | `Features/Admin/Orders/`, `Features/Admin/Returns/`, `Common/Domain/OrderStateMachine.cs` |
| **Admin — Sản phẩm & Danh mục** | `Admin/src/features/products/{pages/ProductsListPage.tsx,pages/ProductDetailPage.tsx,components/ProductForm.tsx,api/adminProductsApi.ts}`, `Admin/src/features/categories/` | `Features/Admin/Products/`, `Features/Admin/Categories/` |
| **Admin — Khuyến mãi & Đánh giá** | `Admin/src/features/promotions/`, `Admin/src/features/evaluations/` | `Features/Admin/Promotions/`, `Features/Admin/Evaluations/` |
| **Admin — Khách hàng, Hội viên, Audit** | `Admin/src/features/customers/`, `Admin/src/features/membership/`, `Admin/src/features/audit-logs/` | `Features/Admin/Customers/`, `Features/Admin/Membership/`, `Features/Admin/AuditLogs/`, `Infrastructure/Audit/AuditLogWriter.cs` |
| **Admin — Phân quyền RBAC & Staff** | `Admin/src/features/rbac/`, `Admin/src/guards/adminPermissionGuard.ts`, `Admin/src/hooks/useAdminPermissions.ts` | `Features/Admin/Rbac/`, `Common/Security/AdminGuard.cs` |

---

## 11. Các lệnh chạy nhanh (Docker & Unit Tests)

### Chạy toàn bộ hệ thống web bằng Docker
```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
```

### Chạy Unit Tests nội bộ (FE / Admin / BE)
```powershell
# 1. Unit tests Frontend Shop (chạy tại thư mục src/)
npm --prefix src run test:web

# 2. Unit tests Frontend Admin (chạy tại thư mục src/)
npm --prefix src run test:admin

# 3. Unit tests Backend .NET (chạy tại thư mục gốc DAFL-Source/)
dotnet test src/Backend.Tests/Backend.Tests.csproj
```
