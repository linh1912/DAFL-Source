# Tài liệu Đặc tả yêu cầu phần mềm (SRS) — DAFL Store

**Phiên bản 2.0 (Cập nhật đối chiếu mã nguồn thực tế)** · Hệ thống Website bán mỹ phẩm DAFL (Website Khách hàng và Trang quản trị Admin) · Đồng bộ trực tiếp với mã nguồn đang chạy.

**Công nghệ:** React 18 + TypeScript + Vite · .NET 8 (Vertical Slice, MediatR, FluentValidation, EF Core) · YARP Gateway · PostgreSQL 16 · Apache Kafka 3.7 · SignalR · Docker Compose.

> **Quy ước đánh dấu cập nhật trong tài liệu:**
> - `[BỔ SUNG TỪ CODE]`: Chi tiết, endpoint, luồng đồng bộ, trường dữ liệu, quy tắc nghiệp vụ hoặc thay đổi mới đã được triển khai và kiểm chứng trong mã nguồn hiện tại.
> - `[CẦN SỬA CODE]`: Điểm sai lệch, thiếu logic hoặc khoảng trống giữa đặc tả nghiệp vụ chuẩn và mã nguồn hiện tại (kèm chính xác file, handler, endpoint để theo dõi/khắc phục).

---

## 1. Giới thiệu

### 1.1. Mục đích

Tài liệu mô tả yêu cầu chức năng và phi chức năng của DAFL Store dưới dạng **use case chi tiết**, mỗi use case gồm luồng chính, luồng thay thế và luồng ngoại lệ, kèm luồng tương tác Web Khách hàng ↔ Trang quản trị Admin, mô hình dữ liệu, danh mục API và yêu cầu phi chức năng. Toàn bộ nội dung được đối chiếu trực tiếp với mã nguồn trong `src/Backend`, `src/Frontend`, `src/Admin` và `src/Shared`.

### 1.2. Phạm vi hệ thống

Hệ thống gồm 6 dịch vụ chạy qua `docker-compose.yml`:

| Thành phần | Container | Cổng | Công nghệ | Trách nhiệm |
|---|---|---|---|---|
| Website Khách hàng | `dafl-frontend` | `3000` | React 18, Vite, SignalR Client | Mua sắm, giỏ hàng, thanh toán, theo dõi đơn, đánh giá, hội viên |
| Trang quản trị Admin | `dafl-admin` | `3001` | React 18, Vite, Recharts | Dashboard, đơn hàng, trả hàng, sản phẩm, khuyến mãi, RBAC |
| Backend API | `dafl-backend` | `5000` / `8080` (Docker) | .NET 8, MediatR, EF Core 8 | Toàn bộ logic nghiệp vụ, JWT, PayOS, RBAC, worker nền, `/uploads` |
| API Gateway | `dafl-gateway` | `8080` | YARP | Điều phối `/api`, `/uploads`, `/health`, `/` cho Website khách hàng |
| Cơ sở dữ liệu | `dafl-postgres` | `5432` | PostgreSQL 16 | 23 bảng nghiệp vụ (`dafl_db`) |
| Message Broker | `dafl-kafka` | `9092` | Kafka 3.7 (KRaft) | Sự kiện `payment-events`, `notification-events` |

`[BỔ SUNG TỪ CODE]` Ngoài 6 container trên, `Program.cs` còn khởi tạo 2 hosted background workers chạy trong `dafl-backend`: `ReservationCleanupWorker` (quét đơn PayOS quá hạn 15 phút) và `KafkaConsumerWorker` (lắng nghe topic `payment-events`, `notification-events` để ghi log gửi email/thông báo). Bộ nhớ đệm `ResilientCacheService` hỗ trợ chế độ Redis hoặc bypass trực tiếp (hiện cấu hình mặc định tắt Redis).

### 1.3. Thuật ngữ

- **JWT và `TokenVersion`:** Token hạn 1 giờ, mang phiên bản token (`claim tv`). Khi khóa tài khoản, đổi mật khẩu, đặt lại mật khẩu hoặc đổi vai trò, hệ thống tăng `TokenVersion++` để vô hiệu hóa ngay mọi JWT cũ.
- **Tồn kho khả dụng:** `Stock - ReservedStock`.
- **`ReservedStock`:** Số lượng giữ chỗ cho đơn PayOS chưa thanh toán (`Pending`), tối đa 15 phút.
- **RBAC (`AdminRoles`):** Phân quyền chi tiết cho khu vực Admin qua `PermissionsJson`, tách biệt tài khoản Khách hàng (`Customer`).
- **FIFO điểm:** Điểm tích lũy có hạn 12 tháng; khi tiêu (`1 điểm = 1.000đ`) trừ lô sắp hết hạn trước (`ExpiresAt` tăng dần).
- **`IdempotencyKey`:** Khóa chống trùng khi đặt hàng; bấm nhiều lần chỉ sinh 1 đơn.
- `[BỔ SUNG TỪ CODE]` **`ExtendedSchemaSync`:** Lớp đồng bộ schema khởi động cùng Backend (`Program.cs` → `DbInitializer`), tự động `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` cho các cột mở rộng mới (`Evaluations.OrderId`, `Evaluations.IsHidden`, `Evaluations.AdminReply`, `Evaluations.AdminRepliedAt`, `Categories.IconUrl`, v.v.) mà không làm mất dữ liệu hiện có.
- `[BỔ SUNG TỪ CODE]` **`SyncUserTierAsync` / `OrderCompletion.ApplyCompletionAsync`:** Dịch vụ đồng bộ tức thời `TotalSpent12m` (tổng tiền hàng đơn `Completed` trong 12 tháng gần nhất trừ giá trị `RefundRecords` của yêu cầu trả hàng đã duyệt) và tự động nâng `MembershipTier` ngay khi đơn hoàn tất hoặc khi Admin cập nhật ngưỡng hạng.
- `[BỔ SUNG TỪ CODE]` **SignalR `/hubs/notifications`:** Kênh WebSocket/LongPolling realtime dùng trên Website Khách hàng để nhận `ReceiveNotification` và `ReceiveOrderStatusUpdate`. Trang Admin hiện chưa kết nối SignalR.

### 1.4. Quy ước đặc tả use case

- **Luồng chính:** Chuỗi bước thành công, đánh số `1, 2, 3...`.
- **Luồng thay thế (`A1, A2...`):** Các lựa chọn hợp lệ khác đường chính nhưng vẫn đạt mục tiêu; ghi rõ rẽ nhánh từ bước nào.
- **Luồng ngoại lệ (`E1, E2...`):** Tình huống lỗi hoặc vi phạm điều kiện; ghi rõ bước phát sinh, phản hồi của hệ thống và trạng thái dữ liệu sau đó.
- **Quy tắc nghiệp vụ (`BR`):** Ràng buộc áp dụng xuyên suốt use case.
- Mọi lỗi xác thực dữ liệu đầu vào do FluentValidation trả về HTTP `400` kèm thông điệp từng trường; lỗi quyền trả `401` (chưa/hết phiên) hoặc `403` (không đủ quyền).

---

## 2. Mô tả tổng thể

### 2.1. Kiến trúc triển khai

- Khách hàng truy cập `dafl-frontend (:3000)` → `nginx.conf` / `dafl-gateway (:8080)` → `dafl-backend (:8080 trong Docker / :5000 ngoài host)`.
- Quản trị viên truy cập `dafl-admin (:3001)` → gọi trực tiếp `/api/admin/*` của Backend (qua Vite proxy dev hoặc nginx proxy `/api`), **không đi qua Gateway**.
- Backend kết nối PostgreSQL (`Npgsql` kèm `EnableRetryOnFailure`), Kafka (`KafkaProducer` & `KafkaConsumerWorker`), SignalR `/hubs/notifications` (đẩy thông báo cho Frontend khách hàng) và PayOS (tạo link QR, nhận webhook HMAC-SHA256).
- `[BỔ SUNG TỪ CODE]` Mọi route `/api/admin/*` đều qua `AdminGuard.RequireSuperAdminAsync` (xác thực JWT, `TokenVersion`, `!IsLocked`, `Role ∈ {SuperAdmin, Admin, AdminStaff}` và kiểm tra `AdminRoles.IsActive` với `AdminStaff`), sau đó các endpoint nghiệp vụ kiểm tra chi tiết từng cặp `(module, action)` qua `AdminGuard.RequirePermissionAsync` / `RequireAnyPermissionAsync` dựa trên `AdminRoles.PermissionsJson`.
- `[BỔ SUNG TỪ CODE]` Tài khoản `Customer` hoặc `AdminStaff` thiếu quyền tương ứng nhận HTTP `403`. Khi upload ảnh (`POST /api/admin/upload`), Backend kiểm tra magic bytes (PNG, JPEG, WebP, GIF, AVIF ≤ 5MB), lưu vào `/app/uploads` và trả về URL tuyệt đối trỏ về `:5000` (`UploadImageHelper.BuildPublicUploadUrl`) vì nginx của `:3000`/`:3001` không phục vụ `/uploads`.

### 2.2. Tác nhân

| Tác nhân | `Users.Role` | Phạm vi |
|---|---|---|
| Khách vãng lai (Guest) | Chưa đăng nhập | Xem sản phẩm, xem đánh giá hiển thị; giỏ hàng lưu `localStorage` (`dafl_guest_cart`); áp thử voucher. Phải đăng nhập khi thanh toán hoặc gửi đánh giá. |
| Khách hàng (Customer) | `Customer`, `AdminRoleId = NULL` | Toàn bộ chức năng mua sắm, giỏ hàng server, sổ địa chỉ, đặt hàng, hủy đơn, xác nhận nhận hàng, yêu cầu trả hàng, đánh giá sản phẩm đã mua, hội viên, thông báo. Bị chặn hoàn toàn khỏi Admin (`403`). |
| Nhân viên quản trị (`AdminStaff`) | `AdminStaff` + `AdminRoleId` | `[BỔ SUNG TỪ CODE]` Truy cập trang Admin theo đúng vai trò gán trong `AdminRoles` (`PermissionsJson`). Cả Backend (`AdminGuard`) lẫn Admin UI (`AdminPage.tsx` `can()`/`routeAllowed`) đều ẩn/chặn module và action không được cấp; không thể gửi đánh giá sản phẩm hoặc tạo yêu cầu trả hàng thay khách hàng. |
| Quản trị viên hệ thống (`SuperAdmin`) | `SuperAdmin` (`ROLE_SUPERADMIN`) | Toàn quyền: vai trò & phân quyền, quản trị viên, nghiệp vụ bán hàng, nhật ký hệ thống (trừ các thao tác chỉ dành cho Khách hàng như gửi đánh giá sản phẩm hay tự tạo yêu cầu trả hàng). |
| Hệ thống ngoài | — | PayOS (tạo link QR và gọi webhook thanh toán), SMTP (`SmtpEmailSender` gửi mã khôi phục mật khẩu), Apache Kafka. |

### 2.3. Danh sách use case

| Mã | Tên use case | Tác nhân |
|---|---|---|
| UC-KH-01 | Đăng ký tài khoản | Guest |
| UC-KH-02 | Đăng nhập | Guest |
| UC-KH-03 | Quên và đặt lại mật khẩu | Guest, SMTP |
| UC-KH-04 | Quản lý hồ sơ, mật khẩu và sổ địa chỉ | Customer |
| UC-KH-05 | Duyệt, lọc, tìm kiếm và xem chi tiết sản phẩm | Guest, Customer |
| UC-KH-06 | Gửi đánh giá sản phẩm (bắt buộc đã mua & nhận hàng) | Customer |
| UC-KH-07 | Quản lý giỏ hàng và gộp giỏ | Guest, Customer |
| UC-KH-08 | Áp mã khuyến mãi và dùng điểm hội viên | Customer (áp thử: Guest) |
| UC-KH-09 | Đặt hàng thanh toán COD | Customer |
| UC-KH-10 | Đặt hàng thanh toán PayOS | Customer, PayOS |
| UC-KH-11 | Hủy đơn hàng | Customer |
| UC-KH-12 | Xác nhận đã nhận hàng & tự động nâng hạng hội viên | Customer (hoặc Admin qua UC-AD-03) |
| UC-KH-13 | Yêu cầu trả hàng | Customer |
| UC-KH-14 | Hội viên, mua lại và thông báo | Customer |
| UC-AD-01 | Đăng nhập và hồ sơ quản trị (`SuperAdmin` & `AdminStaff`) | SuperAdmin, AdminStaff |
| UC-AD-02 | Dashboard và báo cáo doanh thu | Admin (`dashboard:view`) |
| UC-AD-03 | Quản lý đơn hàng và đổi trạng thái | Admin (`orders:*`) |
| UC-AD-04 | Duyệt trả hàng và ghi nhận hoàn tiền | Admin (`returns:*`) |
| UC-AD-05 | Tạo và chỉnh sửa khuyến mãi | Admin (`promotions:*`) |
| UC-AD-06 | Kích hoạt, tắt khẩn cấp, xóa khuyến mãi và xem lịch sử dùng | Admin (`promotions:*`) |
| UC-AD-07 | Quản lý sản phẩm | Admin (`products:*`) |
| UC-AD-08 | Quản lý danh mục | Admin (`categories:*`) |
| UC-AD-09 | Quản lý đánh giá (xem, phản hồi, ẩn/kiểm duyệt, xóa) | Admin (`reviews:*`) |
| UC-AD-10 | Quản lý khách hàng (xem, khóa/mở khóa) | Admin (`customers:*`) |
| UC-AD-11 | Cấu hình hội viên và điều chỉnh điểm | Admin (`membership:*`) |
| UC-AD-12 | Quản lý vai trò và phân quyền (RBAC) | Admin (`admin_roles:*`) |
| UC-AD-13 | Quản lý quản trị viên | Admin (`admin_users:*`) |
| UC-AD-14 | Nhật ký hệ thống (AuditLog) | Admin (`audit_logs:view`) |

### 2.4. `[BỔ SUNG TỪ CODE]` Luồng tương tác & đồng bộ dữ liệu Web Khách hàng ↔ Trang Admin

Hai ứng dụng `dafl-frontend (:3000)` và `dafl-admin (:3001)` dùng chung Backend API và PostgreSQL (`dafl_db`). Bảng dưới đây đặc tả chính xác dữ liệu thay đổi, phản hồi UI và cơ chế đồng bộ thực tế trong code ở cả hai chiều:

#### A. Chiều Trang Admin → Website Khách hàng

| Thao tác trên Admin | Thay đổi tại Backend & Database | Tác động & Hiển thị trên Web Khách hàng | Cơ chế cập nhật trên Web Khách hàng |
|---|---|---|---|
| **1. Thêm / Sửa / Ẩn / Xóa mềm sản phẩm** (`Products`) | Cập nhật `Products` (`IsActive`, `IsDeleted`, `Price`, `Stock`, `ImagesJson`...) + ghi `AuditLogs`. | • `IsActive=false` / `IsDeleted=true`: SP biến mất khỏi trang chủ/tìm kiếm; mở chi tiết trả `404`.<br>• Đổi `Price`: tổng tiền giỏ cập nhật theo giá mới, giỏ login cảnh báo chênh lệch giá.<br>• Đổi `Stock`: cập nhật tồn khả dụng, nút *Thêm vào giỏ*/*Mua ngay* vô hiệu hóa khi hết hàng. | **Tải lại trang / chuyển màn gọi API** (`GET /api/products`, `GET /api/products/{id}`, `GET /api/cart`, `syncGuestCartFromServer()`). Không đẩy SignalR.<br>`[CẦN SỬA CODE]`: `AdminFeatures.cs` chưa gọi `IRedisCacheService` xóa cache nếu sau này bật Redis. |
| **2. Thêm / Sửa / Ẩn / Xóa danh mục** (`Categories`) | Cập nhật `Categories` (`IsActive`, `SortOrder`, `IconUrl`) + ghi `AuditLogs`. | • `IsActive=false`: danh mục ẩn khỏi thanh danh mục và bộ lọc trên Web khách. | **Tải lại trang / gọi lại `GET /api/categories`**. Không có SignalR. |
| **3. Đổi trạng thái đơn hàng / Hủy đơn** (`Orders`) | Cập nhật `Orders.Status`, `OrderStatusHistories`; nếu COD→`Delivered` thêm `PaymentTransactions`; nếu `Completed` gọi `OrderCompletion.ApplyCompletionAsync` (cộng điểm, nâng hạng, tạo `Notification` lên hạng + voucher chào mừng); nếu Admin hủy cộng lại `Stock`/`ReservedStock` và `ReleaseOrderBenefitsAsync`. | • Trong chi tiết đơn hàng của khách (`App.tsx`):<br>  - Nút **Hủy đơn**: chỉ hiện ở `Pending (COD)`, `Paid`, `Confirmed`, `Preparing`; ẩn từ `Shipping` trở đi.<br>  - Nút **Đã nhận hàng**: chỉ hiện khi `status === 'Delivered'`.<br>  - Nút **Yêu cầu trả hàng**: chỉ hiện khi `status === 'Delivered' \|\| 'Completed'` và còn trong hạn 7 ngày.<br>• Khi `Delivered`/`Completed`, sản phẩm trong đơn mở `canReview = true` trên trang chi tiết sản phẩm. | **Khách chỉ thấy trạng thái/nút mới khi tải lại trang hoặc gọi `GET /api/orders/history` / `GET /api/orders/{id}`**. `[CẦN SỬA CODE]`: `ChangeOrderStatusCommandHandler` và `AdminCancelOrderCommandHandler` (`AdminOrderFeatures.cs`) hiện **chưa** tạo bản ghi `Notifications` và **chưa** gọi SignalR `ReceiveOrderStatusUpdate` (dù `Frontend/src/App.tsx:617` đã gắn sẵn listener tự động làm mới lịch sử đơn). |
| **4. Duyệt / Từ chối trả hàng & Ghi nhận hoàn tiền** (`ReturnRequests`, `RefundRecords`) | `ResolveReturnRequestCommandHandler` cập nhật `ReturnRequests.Status`, `Orders.Status` (`Cancelled` nếu trả toàn bộ, `Completed`/`Delivered` nếu từ chối hoặc trả một phần), hoàn kho, `RevokeEarnedPointsAsync`, nhả voucher/điểm (`isFullReturn`), tạo `RefundRecord` (`PendingRefund`) và chạy `SyncUserTierAsync(..., allowDowngrade: true)`. | • Modal theo dõi trả hàng của khách hiển thị trạng thái mới (`Approved`/`Rejected`) và tiến độ hoàn tiền (`PendingRefund`/`Refunded` + `TransactionCode`).<br>• Trang Hội viên cập nhật lại điểm khả dụng, `TotalSpent12m` và hạng mới (có thể hạ hạng). | **Tải lại trang / mở lại chi tiết đơn (`GET /api/orders/{id}/returns`) hoặc trang Hội viên (`GET /api/membership/me`)**. `[CẦN SỬA CODE]`: `ResolveReturnRequestCommandHandler` và `RecordRefundCommandHandler` (`OrderActions.cs`) chưa tạo `Notification` và chưa đẩy SignalR cho khách. |
| **5. Kích hoạt / Tắt khẩn cấp / Sửa / Xóa khuyến mãi** (`Vouchers`) | Cập nhật `Vouchers.Status`, `IsActive`, `MaxUses`, `ExpiryDate`, `DisabledReason`. | • Mã `Active` xuất hiện trong chip chọn nhanh (`GET /api/vouchers`, `GET /api/promotions/mine`).<br>• Mã bị `Disabled` biến mất khỏi danh sách khả dụng và bị từ chối khi bấm Áp dụng / Thanh toán (`400`), nhưng các đơn đã tạo trước đó vẫn giữ nguyên số tiền đã giảm. | **Tải lại giỏ hàng / màn hình thanh toán**. |
| **6. Phản hồi / Ẩn / Hiện / Xóa đánh giá** (`Evaluations`) | Cập nhật `AdminReply`, `AdminRepliedAt`, `IsHidden` hoặc xóa bản ghi; tính lại `Product.Rating` và `Product.ReviewCount` chỉ trên `!IsHidden`. | • Có `AdminReply`: hiển thị khung *"Phản hồi từ DAFL"* dưới đánh giá.<br>• `IsHidden=true` hoặc đã xóa: đánh giá biến mất khỏi `GET /api/products/{id}`, điểm trung bình sao cập nhật lại, và có thể giải phóng quyền đánh giá nếu bản ghi bị xóa. | **Tải lại trang chi tiết sản phẩm (`GET /api/products/{id}`)**. |
| **7. Khóa / Mở khóa khách hàng** (`Users.IsLocked`) | `LockCustomerCommandHandler` đặt `IsLocked=true` và **`TokenVersion++`**. | • Phiên đang đăng nhập của khách trên Web lập tức mất hiệu lực ở request có JWT kế tiếp (`401`/`403` từ backend auth/order/cart) → `App.tsx` xóa token và đưa về màn đăng nhập. | **Tức thì ở lần gọi API có xác thực tiếp theo** (cả login mới cũng bị chặn). |
| **8. Sửa ngưỡng hạng Hội viên / Điều chỉnh điểm** (`MembershipTierConfigs`, `PointTransactions`) | `UpdateMembershipConfigCommandHandler` lưu ngưỡng mới và chạy `SyncUserTierAsync(..., allowDowngrade: true)` cho toàn bộ `Customer`. `AdjustPointsCommandHandler` cộng/trừ FIFO vào `PointTransactions`. | • Khách thấy hạng mới, số điểm mới và ngưỡng freeship mới trên `MembershipPage` và khi thanh toán đơn kế tiếp. | **Mở lại `MembershipPage` (`GET /api/membership/me`, `/points`) hoặc Checkout**. |

#### B. Chiều Website Khách hàng → Trang Admin

| Thao tác trên Web Khách hàng | Thay đổi tại Backend & Database | Tác động & Hiển thị trên Trang Admin | Cơ chế cập nhật trên Trang Admin |
|---|---|---|---|
| **1. Đặt hàng COD / Thanh toán PayOS thành công** | COD tạo `Orders` (`Pending`), trừ `Stock`; PayOS tạo `Orders` giữ chỗ `ReservedStock` rồi `PayOSWebhookCommandHandler` chuyển `Paid`, trừ `Stock`, ghi `PaymentTransactions` và đẩy SignalR `ReceiveOrderStatusUpdate` cho khách + Kafka `payment-events`. | • Đơn xuất hiện trong tab *Đơn hàng*, cập nhật KPI Dashboard (`Đơn chờ xác nhận`, `Doanh thu`), giảm tồn kho khả dụng hiển thị ở bảng *Sản phẩm*. | **Admin tải lại trang, bấm nút Làm mới, hoặc Dashboard tự làm mới mỗi 5 phút** (`AUTO_REFRESH_MS = 300.000ms` ở `Dashboard.tsx`). `[BỔ SUNG TỪ CODE]` Theo `AdminPage.tsx:2669`, trang Admin hiện **không kết nối SignalR**, nên mọi biến động từ phía khách không push realtime tới chuông thông báo Admin. |
| **2. Khách tự hủy đơn (`CancelOrder`) / Bấm Đã nhận hàng (`ConfirmReceived`)** | Cập nhật `Orders.Status`, `OrderStatusHistories`; `ConfirmReceived` gọi `OrderCompletion.ApplyCompletionAsync` (cộng điểm, nâng hạng); `CancelOrder` hoàn kho và nhả điểm/voucher. | • Admin thấy trạng thái mới (`Cancelled` / `Completed`), hạng mới của khách ở tab *Khách hàng*, không còn nút đổi trạng thái đơn trên `OrderDetailPage`. | **Admin tải lại danh sách / chi tiết đơn** (chưa có SignalR push về Admin). |
| **3. Khách gửi Yêu cầu trả hàng (`CreateReturnRequest`)** | Tạo `ReturnRequests` (`Pending`), chuyển `Orders.Status = ReturnRequested`, ghi `PreviousStatus` trong `OrderStatusHistories`. | • Hiển thị yêu cầu mới trong tab *Trả hàng* (tăng badge đếm trên sidebar) với nút *Duyệt / Từ chối*. | **Admin tải lại trang / bấm nút Làm mới ở mục Trả hàng**. `[CẦN SỬA CODE]`: `CreateReturnRequestCommandHandler` chưa tạo bản ghi thông báo cho Admin. |
| **4. Khách gửi đánh giá sản phẩm (`AddEvaluation`)** | Tạo `Evaluations` (gắn `OrderId`), tính lại `Product.Rating` & `ReviewCount`, gọi `_hubContext.Clients.All.ReceiveNotification(...)`. | • Đánh giá mới xuất hiện ở tab *Đánh giá* (badge đếm đánh giá mới 7 ngày tăng), sẵn sàng để Admin phản hồi hoặc ẩn/xóa. | **Admin tải lại tab *Đánh giá* / tải lại trang**. |

---

## 3. Đặc tả use case — Website Khách hàng

Địa chỉ: `http://localhost:3000` (mã nguồn `src/Frontend/`, `src/Shared/`).

### UC-KH-01: Đăng ký tài khoản
- **Tác nhân:** Guest. **API:** `POST /api/auth/register` (`RegisterCommandHandler`, `RegisterCommandValidator`).
- **Tiền điều kiện:** Chưa đăng nhập, mở `AuthModal` (hoặc trang `/register`).
- **Hậu điều kiện:** Tạo bản ghi `Users` (`Role = "Customer"`, `MembershipTier = "Member"`), tạo `Notifications` chào mừng, trả JWT (`TokenVersion` khởi tạo = `0`) và `UserDto`; người dùng ở trạng thái đã đăng nhập.

**Luồng chính**
1. Guest chọn Đăng ký, nhập email, họ tên, mật khẩu (và số điện thoại nếu có).
2. Frontend gửi `POST /api/auth/register`.
3. Hệ thống kiểm tra định dạng email và tên.
4. Hệ thống kiểm tra email chưa tồn tại (`ToLowerInvariant`, không phân biệt hoa thường).
5. Hệ thống kiểm tra mật khẩu theo `PasswordPolicy.Validate`.
6. Hệ thống băm mật khẩu bằng BCrypt, tạo bản ghi `Users`, ghi thông báo chào mừng (`Notifications`), phát sự kiện SignalR tới nhóm `user:{id}` và Kafka `notification-events` (`USER_REGISTER`).
7. Frontend lưu token vào `localStorage`, đóng modal và gọi `POST /api/cart/merge` để gộp giỏ tạm (xem UC-KH-07).

**Luồng thay thế**
- **A1 (bước 1):** Ở tầng Backend, nếu Guest đăng nhập bằng danh tính liên kết ngoài (`/api/auth/social/google`, `/facebook`, `/mock`), hệ thống dùng bảng `UserExternalIdentities` thay cho mật khẩu thường. `[BỔ SUNG TỪ CODE]` Trên UI Website Khách hàng (`AuthModal.tsx`), các nút đăng nhập mạng xã hội đã được gỡ bỏ khỏi giao diện, chỉ giữ form email/mật khẩu.

**Luồng ngoại lệ**
- **E1 (bước 3):** Email sai định dạng → HTTP `400`, hiện lỗi tại ô email, không tạo tài khoản.
- **E2 (bước 4):** Email đã tồn tại → HTTP `400`/`409`, thông báo email đã được sử dụng.
- **E3 (bước 5):** Mật khẩu dưới 8 ký tự hoặc thiếu chữ hoa, chữ thường, chữ số, ký tự đặc biệt → HTTP `400` nêu điều kiện còn thiếu.
- **E4 (bước 6):** Lỗi ghi CSDL → HTTP `500`, không tạo bản ghi (transaction được rollback).

**Quy tắc:** `BR-01` mật khẩu tối thiểu 8 ký tự, có ít nhất 1 chữ hoa, `[BỔ SUNG TỪ CODE]` 1 chữ thường, 1 chữ số, 1 ký tự đặc biệt (`PasswordPolicy.cs`). `BR-02` không bao giờ lưu mật khẩu dạng rõ.

---

### UC-KH-02: Đăng nhập
- **Tác nhân:** Guest. **API:** `POST /api/auth/login` (`LoginCommandHandler`).
- **Tiền điều kiện:** Đã có tài khoản.
- **Hậu điều kiện:** Phiên đăng nhập với JWT hạn 1 giờ (gắn claim `tv = TokenVersion`); `LastLoginAt` được cập nhật.

**Luồng chính**
1. Guest nhập email và mật khẩu, bấm Đăng nhập.
2. Hệ thống tìm tài khoản theo email.
3. Hệ thống kiểm tra tài khoản không bị khóa (`IsLocked = false`).
4. Hệ thống đối chiếu mật khẩu với mã băm BCrypt.
5. Hệ thống cập nhật `LastLoginAt`, tạo thông báo đăng nhập, phát sự kiện `USER_LOGIN` qua Kafka/SignalR.
6. Hệ thống trả JWT (gắn `TokenVersion`) và `UserDto`.
7. Frontend lưu token và tự gọi `POST /api/cart/merge`.

**Luồng thay thế**
- **A1 (bước 1):** Trên Admin App (`src/Admin/src/App.tsx:79`), hỗ trợ nhập bí danh `admin` tự chuẩn hóa thành `admin@dafl.vn`. Trên Frontend Khách hàng, kiểm tra chuẩn email thường.
- **A2 (bước 6):** Nếu `Role` là `SuperAdmin`/`Admin`/`AdminStaff` và đăng nhập từ trang Admin (`:3001`), `App.tsx` điều hướng sang `/admin` và gọi `GET /api/admin/profile` (xem UC-AD-01).

**Luồng ngoại lệ**
- **E1 (bước 2, 4):** Email không tồn tại hoặc sai mật khẩu → HTTP `401`, thông báo chung *"sai thông tin đăng nhập"* (không tiết lộ trường nào sai).
- **E2 (bước 3):** Tài khoản bị khóa → HTTP `403`, từ chối đăng nhập kèm thông báo tài khoản bị khóa.
- **E3 (bước 5):** Kafka không khả dụng → bỏ qua sự kiện Kafka, đăng nhập vẫn thành công.

---

### UC-KH-03: Quên và đặt lại mật khẩu
- **Tác nhân:** Guest, SMTP. **API:** `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`.
- **Hậu điều kiện:** Mật khẩu đổi, `TokenVersion++`, mọi phiên cũ bị thu hồi.

**Luồng chính**
1. Guest bấm Quên mật khẩu và nhập email.
2. Hệ thống sinh mã khôi phục có thời hạn, lưu `PasswordResetCodes`.
3. `SmtpEmailSender` gửi mã tới email.
4. Guest nhập mã và mật khẩu mới.
5. Hệ thống kiểm tra mã hợp lệ, chưa hết hạn, chưa dùng.
6. Hệ thống kiểm tra mật khẩu mới theo `PasswordPolicy`, băm BCrypt và lưu.
7. Hệ thống `TokenVersion++` và đánh dấu mã đã dùng (`UsedAt`).

**Luồng thay thế**
- **A1 (bước 1):** Email không thuộc tài khoản nào → hệ thống vẫn phản hồi như thành công để không lộ danh sách email.

**Luồng ngoại lệ**
- **E1 (bước 3):** Gửi email thất bại → báo lỗi gửi mail, Guest có thể yêu cầu gửi lại.
- **E2 (bước 5):** Mã sai hoặc hết hạn → HTTP `400`, yêu cầu gửi lại mã mới.
- **E3 (bước 6):** Mật khẩu mới không đạt chính sách → HTTP `400`, giữ nguyên mật khẩu cũ và mã còn hiệu lực.

---

### UC-KH-04: Quản lý hồ sơ, mật khẩu và sổ địa chỉ
- **Tác nhân:** Customer. **API:** `GET/PUT /api/auth/profile`, `GET /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/set-password`, `/api/addresses` (`GET`/`POST`/`PUT`/`DELETE`), `PUT /api/addresses/{id}/default`.

**Luồng chính (cập nhật hồ sơ)**
1. Customer mở trang Hồ sơ, sửa `FullName`, `PhoneNumber`, `Address`.
2. Hệ thống kiểm tra số điện thoại khớp `0\d{9}` (10 chữ số bắt đầu bằng `0`).
3. Hệ thống lưu và trả hồ sơ mới.

**Luồng chính (thêm địa chỉ giao hàng)**
1. Customer chọn Thêm địa chỉ, nhập người nhận, điện thoại.
2. Customer chọn Tỉnh/Thành → Quận/Huyện → Phường/Xã (dữ liệu `vietnamProvinces.ts`), nhập địa chỉ chi tiết.
3. Hệ thống lưu vào `UserAddresses`.

**Luồng thay thế**
- **A1:** Customer đánh dấu địa chỉ mặc định → `PUT /api/addresses/{id}/default` gỡ cờ mặc định (`IsDefault`) của địa chỉ cũ.
- **A2:** Tài khoản đăng nhập bằng danh tính liên kết ngoài chưa có mật khẩu (`HasPassword = false`) dùng `POST /api/auth/set-password` để đặt mật khẩu lần đầu.
- **A3:** Customer đổi mật khẩu bằng `POST /api/auth/change-password`; thành công thì `TokenVersion++`.

**Luồng ngoại lệ**
- **E1:** Số điện thoại sai định dạng → HTTP `400`, không lưu.
- **E2:** Mật khẩu cũ không khớp khi đổi mật khẩu → HTTP `400`.
- **E3:** Mật khẩu mới không đạt `PasswordPolicy` → HTTP `400`.
- **E4:** Xóa hoặc sửa địa chỉ không thuộc về người dùng → HTTP `404`/`403`.
- **E5:** Token hết hạn hoặc `TokenVersion` không khớp → HTTP `401`, yêu cầu đăng nhập lại.

---

### UC-KH-05: Duyệt, lọc, tìm kiếm và xem chi tiết sản phẩm
- **Tác nhân:** Guest, Customer. **API:** `GET /api/categories`, `GET /api/products`, `GET /api/products/{id}`, `POST /api/newsletter/subscribe`.
- **Trang liên quan:** Trang chủ `/`, Giới thiệu `/about`, Khuyến mãi `/promotions`, Sản phẩm `/products` (`CatalogSection.tsx`, `CategoryFilter.tsx`), Chi tiết sản phẩm (`ProductGallery.tsx`).

**Luồng chính**
1. Người dùng mở Trang chủ, thấy banner, dải danh mục nổi bật và khu vực sản phẩm (Mới nhất, Khuyến mãi, Lọc nhanh).
2. Người dùng chọn một danh mục trong bộ lọc bên trái hoặc thanh tab danh mục (`categoryId`).
3. Người dùng lọc theo khoảng giá có sẵn (`Dưới 100.000đ`, `100.000–300.000đ`, `300.000–500.000đ`, `500.000–1.000.000đ`, `Trên 1.000.000đ`).
4. Frontend gọi `GET /api/products` (`ListProductsQueryHandler`) với các tham số `[BỔ SUNG TỪ CODE]`: `categoryId`, `search`, `priceFrom`, `priceTo`, `sort` (`newest`, `price_asc`, `price_desc`), `page`, `pageSize` (mặc định `12` sản phẩm/trang). Chỉ trả sản phẩm có `IsActive = true && !IsDeleted`.
5. Người dùng bấm một sản phẩm; Frontend gọi `GET /api/products/{id}` (`GetProductDetailQueryHandler`, có truyền `CurrentUserId` nếu đã đăng nhập).
6. Hệ thống trả về `ProductDetailDto` (`Id`, `CategoryId`, `CategoryName`, `Name`, `Slug`, `Description`, `Price`, `OriginalPrice`, `Stock`, `AvailableStock`, `ImageUrl`, `Images`, `Rating`, `ReviewCount`, `Evaluations` chỉ gồm bản ghi `!IsHidden`, và `[BỔ SUNG TỪ CODE]` `CanReview`, `ReviewEligibilityReason`).

**Luồng thay thế**
- **A1 (bước 3):** Nhập khoảng giá tay `Từ (đ)` – `Đến (đ)` rồi bấm Áp dụng.
- **A2 (bước 4):** Tìm theo từ khóa trên Header/trang sản phẩm, đổi sắp xếp `Mới nhất` / `Giá tăng` / `Giá giảm`, đổi dạng xem lưới/danh sách.
- **A3:** Đăng ký nhận bản tin ở Footer (`POST /api/newsletter/subscribe`, lưu bảng `NewsletterSubscriptions`).

**Luồng ngoại lệ**
- **E1 (bước 4):** Không có sản phẩm khớp bộ lọc → hiển thị trạng thái rỗng, nút gợi ý bỏ lọc.
- **E2 (bước 5):** Sản phẩm không tồn tại hoặc đã ẩn (`!IsActive`) / xóa mềm → HTTP `404`.
- **E3 (bước 6):** Tồn kho khả dụng bằng `0` → hiển thị `Hết hàng`, vô hiệu hóa nút *Thêm vào giỏ* / *Mua ngay*.
- **E4 (A3):** Email bản tin sai định dạng → HTTP `400`; email đã đăng ký → trả `200` thông báo đã đăng ký, không tạo bản ghi trùng.

---

### UC-KH-06: Gửi đánh giá sản phẩm
- **Tác nhân:** Customer. **API:** `POST /api/products/{id}/evaluations` (`AddEvaluationCommandHandler`, `Program.cs:555-570`). Giao diện: `ReviewForm.tsx`, `App.tsx`.
- **Tiền điều kiện:**
  - `[BỔ SUNG TỪ CODE]` Phải **đăng nhập bằng tài khoản `Customer`** (JWT hợp lệ; `UserId` được server ép lấy từ `HttpContext.GetCurrentUserId()`, bỏ qua `UserId` trong body request).
  - `[BỔ SUNG TỪ CODE]` Tài khoản không bị khóa (`!IsLocked`) và phải có ít nhất 1 đơn hàng chứa sản phẩm ở trạng thái **`Delivered` (Đã giao) hoặc `Completed` (Hoàn tất)** chưa dùng hết lượt đánh giá.
- **Hậu điều kiện:** Thêm bản ghi `Evaluations` (gắn `UserId`, `OrderId`, `IsHidden = false`), tính lại `Product.Rating` và `Product.ReviewCount` trên các đánh giá đang hiển thị (`!IsHidden`), hiển thị ngay trong danh sách đánh giá sản phẩm.

**Luồng chính**
1. Customer mở trang chi tiết sản phẩm; `GET /api/products/{id}` gọi `CheckReviewEligibilityAsync` kiểm tra điều kiện mua hàng & số đơn hợp lệ chưa đánh giá để trả về `canReview` và `reviewEligibilityReason`.
2. Nếu `canReview = true`, giao diện (`ReviewForm.tsx`) cho phép Customer chọn số sao (1–5) và nhập nội dung nhận xét (tối đa 1000 ký tự).
3. Frontend gửi `POST /api/products/{id}/evaluations` kèm JWT.
4. Backend kiểm tra JWT (bước 4a), kiểm tra số sao `1..5` và nội dung không rỗng `≤ 1000` ký tự (bước 4b), kiểm tra sản phẩm tồn tại & đang bán (bước 4c).
5. Backend gọi `CheckReviewEligibilityAsync` kiểm tra `user.Role == "Customer"`, tìm các đơn `Delivered`/`Completed` của user có chứa sản phẩm, so sánh với các `Evaluations.OrderId` đã đánh giá trước đó để bảo đảm **mỗi sản phẩm trong mỗi đơn hàng chỉ được đánh giá 1 lần** (`remainingOrderIds` vs `unlinkedReviewCount`).
6. Hệ thống lưu bản ghi `Evaluations` (lấy `UserName` theo `user.FullName` trên server, gắn `OrderId = nextOrderId`), tính lại `Rating` (làm tròn 1 chữ số thập phân) & `ReviewCount` của sản phẩm từ các bản ghi `!IsHidden`.
7. Danh sách đánh giá được làm mới và hiển thị đánh giá vừa gửi.

**Luồng thay thế**
- **A1 (bước 1):** Khách hàng xem đánh giá kèm **phản hồi của quản trị viên DAFL** (`AdminReply`, `AdminRepliedAt`) hiển thị ngay bên dưới mỗi nhận xét (`App.tsx:3739-3755`).

**Luồng ngoại lệ**
- **E1 (bước 3):** Chưa đăng nhập / JWT hết hạn → **HTTP `401`** (*"Bạn cần đăng nhập để gửi đánh giá sản phẩm."*), Frontend giữ nội dung và gợi ý đăng nhập.
- **E2 (bước 5):** Tài khoản không phải `Customer` (ví dụ `SuperAdmin`/`AdminStaff`) → **HTTP `400`** (*"Tài khoản quản trị không thể gửi đánh giá sản phẩm."*).
- **E3 (bước 5):** Customer chưa từng mua hoặc đơn chứa sản phẩm chưa ở trạng thái `Delivered`/`Completed` → **HTTP `400`** (*"Chỉ khách hàng đã mua và nhận sản phẩm này mới có thể đánh giá."*), trên UI hiển thị khung `review-eligibility-notice`.
- **E4 (bước 5):** Đã đánh giá hết số đơn hợp lệ đã mua (`1 lần / sản phẩm / đơn`) → **HTTP `400`** (*"Bạn đã đánh giá sản phẩm này cho đơn hàng đã mua."*).
- **E5 (bước 4b, 4c):** Số sao ngoài `1..5`, nhận xét rỗng/quá 1000 ký tự, hoặc sản phẩm ngừng bán → **HTTP `400`** (*"Không tìm thấy sản phẩm."* khi sản phẩm không tồn tại/đã xóa).

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `ProductDetailAndEvaluations.cs:233` (`AddEvaluationCommandHandler`), sau khi lưu đánh giá, Backend gọi `_hubContext.Clients.All.ReceiveNotification(notif)` phát thông báo tới **tất cả client đang kết nối** nhưng không lưu vào bảng `Notifications`. Nên đổi sang chỉ thông báo tới nhóm Admin hoặc lưu `Notifications` cho Admin để tránh đẩy toast đánh giá sang phiên của khách hàng khác.

---

### UC-KH-07: Quản lý giỏ hàng và gộp giỏ
- **Tác nhân:** Guest, Customer. **API:** `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/{id}`, `DELETE /api/cart/items/{id}`, `POST /api/cart/merge`. **Giao diện:** `CartDrawer.tsx`, `/cart`.
- **Hậu điều kiện:** Guest — giỏ lưu ở `localStorage` (`dafl_guest_cart`); Customer — giỏ lưu ở `Carts`/`CartItems`.

**Luồng chính (Customer đã đăng nhập)**
1. Customer bấm *Thêm vào giỏ* trên một sản phẩm với số lượng $n$.
2. Frontend gửi `POST /api/cart/items`.
3. Hệ thống kiểm tra sản phẩm tồn tại và `IsActive = true && !IsDeleted`.
4. Hệ thống kiểm tra $n + \text{số lượng đã có trong giỏ}$ không vượt `Stock - ReservedStock`.
5. Hệ thống thêm hoặc cộng dồn `CartItems`, trả giỏ hàng mới.
6. Customer sửa số lượng (`PUT /api/cart/items/{id}`) hoặc xóa dòng (`DELETE /api/cart/items/{id}`); hệ thống kiểm tra lại tồn kho ở mỗi lần sửa.

**Luồng thay thế**
- **A1 (bước 1, Guest):** Giỏ lưu `localStorage`; khi mở trang/reload, `syncGuestCartFromServer()` đồng bộ lại giá và tồn kho mới nhất từ `GET /api/products`.
- **A2 (gộp giỏ sau đăng nhập):** Sau UC-KH-01/02, Frontend gọi `POST /api/cart/merge` (`MergeCartCommandHandler`) gộp số lượng từ giỏ tạm vào giỏ DB, kẹp theo `Stock - ReservedStock`, rồi xóa giỏ tạm trên trình duyệt.
- **A3:** Giá sản phẩm thay đổi từ lần thêm trước → giỏ hiển thị cờ báo đổi giá, tổng tiền dùng giá mới.

**Luồng ngoại lệ**
- **E1 (bước 3):** Sản phẩm bị ẩn (`IsActive = false`) → HTTP `400`, thông báo sản phẩm ngừng bán, không thêm.
- **E2 (bước 4):** Vượt tồn kho khả dụng → HTTP `400`, giữ số lượng cũ và báo số lượng tối đa còn lại.
- **E3 (A2):** Một dòng trong giỏ tạm vượt tồn kho → số lượng bị kẹp về mức khả dụng; sản phẩm hết hàng/ngừng bán bị bỏ khỏi giỏ gộp kèm thông báo.
- **E4:** Token hết hạn khi thao tác → HTTP `401`, yêu cầu đăng nhập lại; giỏ DB vẫn giữ nguyên.

**Quy tắc:** `BR-03` giỏ hàng không lưu giá cố định; mọi giá dùng cho tính tiền và thanh toán đều lấy từ `Products.Price` hiện hành tại server.

---

### UC-KH-08: Áp mã khuyến mãi và dùng điểm hội viên
- **Tác nhân:** Customer (Guest được áp thử trên `/api/promotions/validate`). **API:** `GET /api/vouchers`, `GET /api/promotions/mine` (`/api/membership/vouchers`), `POST /api/vouchers/apply`, `POST /api/promotions/validate`. **Giao diện:** `VoucherSection.tsx`, `handleApplyVoucher()`.
- **Tiền điều kiện:** Giỏ hàng có ít nhất 1 sản phẩm.
- **Hậu điều kiện:** Hiển thị số tiền giảm dự kiến. **Không trừ lượt dùng ở use case này;** lượt chỉ bị trừ khi đặt hàng thành công (`UC-KH-09`/`10`).

**Luồng chính**
1. Customer mở Giỏ hàng / Thanh toán; Frontend tải danh sách mã công khai (`GET /api/vouchers`) và mã cá nhân (`GET /api/promotions/mine` nếu đã đăng nhập).
2. Customer nhập mã hoặc chọn nhanh một mã (chip), bấm Áp dụng.
3. Frontend gửi `POST /api/promotions/validate` (hoặc `/api/vouchers/apply`).
4. `PromotionValidation.ValidateAsync` chạy **9 bước kiểm tra**:
   1) Mã tồn tại, `IsActive = true`, `Status == "Active"`, đúng chủ sở hữu nếu có `OwnerUserId`.
   2) `StartDate <= now < ExpiryDate`.
   3) `UsedCount < MaxUses`.
   4) Số lần người này đã dùng `< MaxUsesPerUser` (kiểm tra bảng `PromotionUsages`).
   5) `SubTotal >= MinOrderAmount`.
   6) Đúng phạm vi `All` / `Category` (`ScopeCategoryId`) / `Product` (`ScopeProductIds`), tính trên `EligibleSubTotal`.
   7) Đạt hạng tối thiểu `MinTier` (`Member < Silver < Gold < Diamond`).
   8) Tối đa 1 voucher tiền hàng + 1 voucher freeship trên 1 đơn.
   9) Tính giảm và kẹp trần: `Percentage` kẹp `MaxDiscountAmount`; `Fixed` giảm đúng `DiscountValue`; `FreeShip` kẹp theo phí ship thực tế; `[BỔ SUNG TỪ CODE]` mã test `FORDEV` đưa tổng tiền hàng + ship về đúng `2.000đ` (`shippingFee = 0`, `discountAmount = Math.Max(0, subTotal - 2000)`); không vượt `EligibleSubTotal`.
5. Hệ thống trả `DiscountAmount` (và/hoặc `ShippingDiscount`) đã kẹp trần.
6. Giao diện cập nhật tổng tiền; Customer có thể bật/nhập thêm số điểm muốn quy đổi.

**Luồng thay thế**
- **A1 (bước 2):** Áp đồng thời 1 mã tiền hàng (`VoucherCode`) và 1 mã freeship (`FreeShipVoucherCode`); hệ thống tính từng mã riêng.
- **A2 (bước 6):** Dùng điểm — `1 điểm = 1.000đ`, tối đa trên tiền hàng còn lại sau voucher theo hạng: Thường `10%`, Bạc `15%`, Vàng `20%`, Kim cương `30%`. Khi áp `FORDEV`, Frontend và Backend chặn không cho dùng điểm (`0 điểm`).
- **A3:** Phí ship chuẩn `25.000đ`; miễn phí ship khi `SubTotal >= 299.000đ`, hoặc theo hạng hội viên (Bạc từ `199.000đ`, Vàng từ `99.000đ`, Kim cương mọi đơn), hoặc mã `FreeShip`.
- **A4 (bước 1):** Khi đã đăng nhập, `GET /api/promotions/mine` trả kèm voucher cá nhân (`OwnerUserId`: voucher sinh nhật, voucher chào hạng mới).

**Luồng ngoại lệ**
- **E1 (bước 1):** Mã không tồn tại, bị tắt hoặc thuộc người khác → `"mã không hợp lệ"`.
- **E2 (bước 2):** Mã chưa tới ngày hoặc đã hết hạn → `"mã đã hết hạn / chưa có hiệu lực"`.
- **E3 (bước 3, 4):** Hết lượt toàn hệ thống hoặc quá lượt/người → `"mã đã hết lượt sử dụng"`.
- **E4 (bước 5):** Chưa đủ đơn tối thiểu → báo số tiền còn thiếu.
- **E5 (bước 6):** Giỏ không có sản phẩm thuộc phạm vi áp dụng → `"mã không áp dụng cho sản phẩm trong giỏ"`.
- **E6 (bước 7):** Chưa đạt hạng tối thiểu → báo hạng tối thiểu cần có.
- **E7 (bước 8):** Đã có mã cùng loại → từ chối áp thêm.
- **E8:** Số điểm nhập vượt điểm khả dụng hoặc vượt % tối đa → hệ thống kẹp về mức tối đa cho phép.
- Ở mọi ngoại lệ: giỏ và các mã đã áp trước đó giữ nguyên, không trừ lượt.

---

### UC-KH-09: Đặt hàng thanh toán COD
- **Tác nhân:** Customer. **API:** `POST /api/orders/checkout` (`CheckoutCommandHandler`, `CheckoutCommand.cs`).
- **Tiền điều kiện:** Đã đăng nhập; giỏ có sản phẩm hợp lệ; có đầy đủ họ tên, điện thoại, địa chỉ nhận hàng; Frontend gửi `IdempotencyKey`.
- **Hậu điều kiện:** Tạo `Orders` ở trạng thái `Pending` (*Chờ xác nhận*), `StockDeducted = true`; giỏ hàng được xóa.

**Luồng chính (trong một Database Transaction kèm `CreateExecutionStrategy`)**
1. Customer chọn thanh toán **COD** và bấm *Đặt hàng*.
2. Hệ thống kiểm tra `IdempotencyKey` chưa có đơn nào.
3. Hệ thống kiểm tra từng dòng: sản phẩm `IsActive && !IsDeleted` và `qty <= Stock - ReservedStock`.
4. Hệ thống chạy lại `PromotionValidation.ValidateAsync` cho mã tiền hàng + mã freeship, tính lại giá, phí ship (miễn theo ngưỡng `299.000đ` hoặc hạng) và điểm dùng theo bảng cấu hình DB.
5. Hệ thống sinh mã `DH{yyyyMMdd}-{seq}` (ví dụ `DH20261214-0001`) và `OrderCode` dạng số.
6. Hệ thống tạo `Orders`, `OrderItems`, `OrderStatusHistories`; trừ trực tiếp `Product.Stock -= qty`; đặt `StockDeducted = true`.
7. Hệ thống tăng `Voucher.UsedCount++` và ghi `PromotionUsages`; trừ điểm FIFO (`MembershipService.UsePointsAsync`) nếu có dùng điểm.
8. Hệ thống xóa giỏ hàng (`CartItems`), commit giao dịch, ghi `Notifications` + phát SignalR/Kafka nếu cấu hình.
9. Giao diện chuyển trang *Đặt hàng thành công* với mã đơn thực tế.

**Luồng thay thế**
- **A1 (bước 2):** Đã có đơn cùng `IdempotencyKey` (bấm 2 lần, mạng lag) → trả lại đúng đơn cũ, không tạo đơn thứ hai.
- **A2 (bước 7):** Không áp voucher/điểm → bỏ qua bước tương ứng.

**Luồng ngoại lệ**
- **E1 (bước 3):** Một sản phẩm hết hàng hoặc không đủ số lượng → HTTP `400`, rollback toàn bộ, không trừ kho, báo dòng bị thiếu; giỏ giữ nguyên.
- **E2 (bước 4):** Voucher không còn hợp lệ (hết hạn/hết lượt) → HTTP `400`, rollback, báo mã bị từ chối để Customer bỏ mã và đặt lại.
- **E3 (bước 1):** Thiếu địa chỉ hoặc số điện thoại sai → HTTP `400`.
- **E4 (bước 1):** Chưa đăng nhập → HTTP `401`.
- **E5 (bước 6–8):** Lỗi ghi CSDL → rollback toàn bộ (kho, voucher, điểm, đơn đều không đổi), HTTP `500`.

---

### UC-KH-10: Đặt hàng thanh toán PayOS
- **Tác nhân:** Customer, PayOS. **API:** `POST /api/orders/checkout`, `POST /api/payments/payos-webhook` (`PayOSWebhookCommandHandler`), `GET /api/payments/status/{orderCode}`; worker `ReservationCleanupWorker`.
- **Hậu điều kiện:** Thành công → `Paid`, `StockDeducted = true`; quá hạn 15 phút → `Expired`, kho/voucher/điểm được nhả.

**Luồng chính**
1. Customer chọn **PayOS** và bấm *Đặt hàng*.
2. Hệ thống thực hiện bước 2–5 của UC-KH-09.
3. Hệ thống tạo `Orders` ở `Pending`, `ExpiresAt = now + 15 phút`, `StockDeducted = false`; tăng giữ chỗ `Product.ReservedStock += qty` (chưa trừ `Stock`).
4. Hệ thống ghi `PromotionUsages`, trừ điểm (nếu có) như UC-KH-09 và gọi `PayOSService` tạo link/QR thanh toán (`PayOSCheckoutUrl`).
5. Frontend chuyển Customer tới màn hình QR VietQR / cổng PayOS.
6. Customer quét QR thanh toán; PayOS gọi `POST /api/payments/payos-webhook`.
7. Hệ thống xác minh chữ ký HMAC-SHA256 (`VerifyWebhookSignature`).
8. Trong transaction: hệ thống chuyển đơn sang `Paid`, trừ kho thật `Stock -= qty`, giải phóng giữ chỗ `ReservedStock -= qty`, đặt `StockDeducted = true`, ghi `PaymentTransaction`, phát Kafka `payment-events` và đẩy SignalR `ReceiveOrderStatusUpdate` về Frontend.
9. Frontend nhận SignalR hoặc polling `GET /api/payments/status/{orderCode}` và hiển thị trang Đặt hàng thành công.

**Luồng thay thế**
- **A1 (bước 6):** PayOS gửi webhook lặp cho đơn đã `Paid` → xử lý idempotent, không trừ kho lần hai.
- **A2 (bước 5):** Customer đóng tab rồi mở lại từ *Lịch sử đơn*; link/QR thanh toán còn dùng được đến hết 15 phút (`ExpiresAt`).

**Luồng ngoại lệ**
- **E1 (bước 4):** PayOS không tạo được link → rollback giao dịch, nhả `ReservedStock`, báo lỗi để Customer thử lại hoặc chọn COD.
- **E2 (bước 7):** Chữ ký sai hoặc thiếu → từ chối webhook, không đổi trạng thái đơn, không trừ kho.
- **E3 (bước 6):** Customer không thanh toán trong 15 phút → `ReservationCleanupWorker` (quét mỗi 60 giây) tìm đơn `Pending + PayOS` có `ExpiresAt <= now`, nhả `ReservedStock`, gọi `ReleaseOrderBenefitsAsync` (hoàn điểm, nhả lượt voucher), chuyển đơn `Expired`.
- **E4 (bước 6):** Webhook tới sau khi đơn đã `Expired` → không chuyển lại `Paid`; ghi nhận để đối soát hoàn tiền thủ công.
- **E5 (bước 3):** Hết hàng ở thời điểm đặt → HTTP `400`, rollback, không giữ chỗ.

---

### UC-KH-11: Hủy đơn hàng
- **Tác nhân:** Customer. **API:** `POST /api/orders/{id}/cancel` (`CancelOrderCommandHandler`, `OrderStateMachine.CustomerCanCancel`).
- **Tiền điều kiện:** Đơn thuộc về Customer; trạng thái `Pending` (COD), `Paid`, `Confirmed` hoặc `Preparing`.
- **Hậu điều kiện:** Đơn chuyển `Cancelled`; kho (`Stock` hoặc `ReservedStock`), điểm đã dùng, lượt voucher được hoàn 1 lần.

**Luồng chính (trong một Transaction)**
1. Customer mở chi tiết đơn, bấm *Hủy đơn* (`handleCancelOrder()`), nhập lý do (nếu có).
2. Hệ thống kiểm tra quyền sở hữu (`order.UserId == request.UserId`) và `cancellable`.
3. Hệ thống hoàn kho: `Stock += qty` nếu `StockDeducted = true`, ngược lại `ReservedStock = Math.Max(0, ReservedStock - qty)`.
4. Hệ thống gọi `MembershipService.ReleaseOrderBenefitsAsync`: xóa `PromotionUsages`, `UsedCount--`, tạo giao dịch `REFUND` hoàn điểm đã tiêu (hạn 12 tháng).
5. Hệ thống chuyển đơn `Cancelled`, ghi `CancelReason`, `CancelledAt`, `OrderStatusHistories`.

**Luồng thay thế / Ghi chú đối chiếu code**
- **A1 (bước 2):** Với đơn đã `Paid` bằng PayOS bị hủy: `[CẦN SỬA CODE]` Tại `CancelOrderCommand.cs` (hủy phía khách) và `AdminOrderFeatures.cs:255` (hủy phía Admin), hệ thống hoàn kho/điểm/voucher và chuyển đơn `Cancelled`, **nhưng chưa tự tạo bản ghi `RefundRecords` (`PendingRefund`)** như trong luồng duyệt trả hàng (`ResolveReturnRequestCommandHandler` mới tạo `RefundRecord`). Nên bổ sung tạo `RefundRecord` ngay khi hủy đơn `Paid` để kế toán/Admin có thể ghi nhận mã hoàn tiền tại mục Trả hàng/Hoàn tiền.

**Luồng ngoại lệ**
- **E1 (bước 2):** Đơn ở `Shipping`, `Delivered`, `Completed`, `ReturnRequested`, `Cancelled` hoặc `Expired` → HTTP `400` (*"Đơn không còn có thể hủy"*), hướng dẫn dùng *Yêu cầu trả hàng* nếu đã giao.
- **E2 (bước 2):** Đơn `Pending + PayOS` (chưa thanh toán) → không hủy tay; tự `Expired` sau 15 phút.
- **E3 (bước 2):** Đơn không thuộc về người dùng → HTTP `400` (*"Không có quyền truy cập đơn hàng này."*).
- **E4 (bước 4):** `ReleaseOrderBenefitsAsync` chạy lặp → idempotent, không hoàn điểm hay giảm `UsedCount` lần thứ hai.
- **E5:** Lỗi giữa chừng → rollback, đơn giữ trạng thái cũ.

---

### UC-KH-12: Xác nhận đã nhận hàng & Tự động nâng hạng Hội viên
- **Tác nhân:** Customer (hoặc Admin chuyển sang `Completed`). **API:** `POST /api/orders/{id}/confirm-received` (`ConfirmReceivedCommandHandler`, `OrderCompletion.ApplyCompletionAsync`).
- **Tiền điều kiện:** Đơn thuộc về Customer và ở trạng thái `Delivered`.
- **Hậu điều kiện:** Đơn chuyển `Completed` (`CompletedAt = now`); điểm được cộng vào `PointTransactions` (`EARN`); `TotalSpent12m` cập nhật theo tổng chi tiêu 12 tháng trừ hoàn trả; nếu chạm ngưỡng cao hơn thì `MembershipTier` tự động nâng hạng kèm voucher chào mừng.

**Luồng chính**
1. Customer mở chi tiết đơn `Delivered` trên Web khách và bấm **"Đã nhận hàng"** (`data-testid="confirm-received-btn"`).
2. Hệ thống kiểm tra đơn thuộc Customer và đang ở `Delivered`.
3. Hệ thống chuyển đơn sang `Completed`, ghi `OrderStatusHistories`.
4. `OrderCompletion.ApplyCompletionAsync` tính tiền hàng hợp lệ:
   - `goods = Math.Max(0m, SubTotal - DiscountAmount - PointsDiscount)`
   - `[BỔ SUNG TỪ CODE]` `effectiveGoods = goods > 0m ? goods : order.TotalAmount` (đảm bảo đơn test `FORDEV` cũ hay đơn đã thanh toán thực vẫn được ghi nhận doanh thu tích lũy).
   - Cộng điểm: `Floor(effectiveGoods / SpendPerPoint)` theo cấu hình hạng hiện tại (hạn 12 tháng, lưu `PointsEarned` trên `Orders`).
5. `[BỔ SUNG TỪ CODE]` Hệ thống gọi `MembershipService.SyncUserTierAsync(_db, user, ct, extraCompletedGoods: effectiveGoods, allowDowngrade: false)`:
   - `RecalculateSpent12mAsync` cộng toàn bộ đơn `Completed` trong 12 tháng gần nhất **trừ đi** tổng `RefundRecords.Amount` gắn với `ReturnRequests` có `Status == "Approved"`.
   - Cộng thêm `extraCompletedGoods` (đơn hiện tại chưa commit trước `SaveChanges`).
   - So sánh `TotalSpent12m` với `MembershipTierConfigs` để tìm hạng cao nhất đạt được (`TierForSpent`).
   - Nếu `TierRank(target) > TierRank(user.MembershipTier)` → cập nhật `user.MembershipTier = target` ngay lập tức.
6. Nếu được nâng hạng: hệ thống tạo voucher chào mừng giảm `10%` (tối đa `100.000đ`, hạn 14 ngày, `OwnerUserId = user.Id`) và ghi bản ghi `Notifications` chúc mừng lên hạng.
7. Frontend gọi lại `GET /api/membership/me` và cập nhật trạng thái đơn + hạng/điểm mới trên UI.

**Luồng thay thế**
- **A1:** Admin chuyển đơn `Delivered` → `Completed` từ trang quản trị (`UC-AD-03`) → chạy cùng hàm `OrderCompletion.ApplyCompletionAsync`.
- **A2 (bước 5):** Chưa đạt ngưỡng hạng cao hơn → chỉ cập nhật `TotalSpent12m` và cộng điểm, giữ nguyên hạng.

**Luồng ngoại lệ**
- **E1 (bước 2):** Đơn chưa ở `Delivered` → HTTP `400`.
- **E2 (bước 4):** Bấm lặp hoặc Admin và Customer cùng xác nhận → `ApplyCompletionAsync` kiểm tra `if (order.CompletedAt != null) return;`, đảm bảo idempotent, không cộng điểm hai lần.

**Ghi chú đối chiếu & chẩn đoán đã xử lý trong code:**
- `[BỔ SUNG TỪ CODE]` Trước khi vá lỗi ở `CheckoutCommand.cs`, `MembershipService.cs`, `OrderCompletion.cs` và `AdminPromotionFeatures.cs`: (1) mã `FORDEV` trừ hết tiền hàng khiến `SubTotal - DiscountAmount = 0`; (2) `RecalculateSpent12mAsync` chưa trừ tiền hoàn trả hàng; (3) `UpdateMembershipConfigCommandHandler` lưu ngưỡng mới không đồng bộ lại hạng khách hàng. Các lỗi này đã được sửa hoàn toàn, tài khoản hoàn tất đơn sẽ tự động nâng hạng ngay khi đơn sang `Completed` hoặc khi Admin đổi ngưỡng hạng.
- `[CẦN SỬA CODE]` Tại `OrderCompletion.cs:35`, khi nâng hạng hệ thống chỉ thêm bản ghi vào bảng `Notifications` mà chưa gọi `IHubContext<NotificationHub>` đẩy realtime tới khách đang online (khách chỉ thấy thông báo khi mở chuông / tải lại).

---

### UC-KH-13: Yêu cầu trả hàng
- **Tác nhân:** Customer (`Role == "Customer"`). **API:** `POST /api/orders/{id}/returns`, `GET /api/orders/{id}/returns` (`CreateReturnRequestCommandHandler`, `OrderActions.cs`). **Giao diện:** `Frontend/src/App.tsx` (`return-order-dialog`).
- **Tiền điều kiện:**
  - `[BỔ SUNG TỪ CODE]` Chỉ tài khoản `Customer` sở hữu đơn hàng mới được tạo yêu cầu trả hàng (`Admin` không được tự tạo hoặc ép đơn sang `ReturnRequested`).
  - `[BỔ SUNG TỪ CODE]` Đơn hàng phải ở trạng thái **`Delivered` hoặc `Completed`** và còn trong vòng **7 ngày** kể từ `DeliveredAt ?? CompletedAt ?? CreatedAt`.
- **Hậu điều kiện:** Tạo bản ghi `ReturnRequests` (`Status = "Pending"`), đơn chuyển sang `ReturnRequested` (ghi `PreviousStatus` trong `OrderStatusHistories`).

**Luồng chính**
1. Customer mở chi tiết đơn `Delivered` hoặc `Completed` (trong 7 ngày), bấm **"Yêu cầu trả hàng"**.
2. Customer chọn sản phẩm trong đơn, số lượng trả ($\le$ số lượng đã mua), lý do (bắt buộc, $\le 500$ ký tự) và ghi chú minh chứng/chi tiết (không bắt buộc, $\le 1000$ ký tự).
3. Frontend gửi `POST /api/orders/{id}/returns`.
4. Hệ thống kiểm tra tài khoản là `Customer`, kiểm tra quyền sở hữu đơn, kiểm tra trạng thái là `Delivered`/`Completed` và chưa quá 7 ngày, kiểm tra số lượng trả cộng dồn các yêu cầu chưa bị từ chối (`Status != "Rejected"`) không vượt số lượng đã mua.
5. Hệ thống tạo `ReturnRequests` (`Status = "Pending"`), chuyển `Orders.Status = ReturnRequested`, ghi `OrderStatusHistories` kèm `PreviousStatus`.
6. Customer theo dõi trạng thái xử lý & hoàn tiền trên chi tiết đơn qua `GET /api/orders/{id}/returns`.

**Luồng thay thế**
- **A1:** Admin từ chối trả hàng → đơn quay về trạng thái trước (`Completed` nếu đã có `CompletedAt`, ngược lại `Delivered`); Customer vẫn có thể xác nhận nhận hàng (`UC-KH-12`) nếu ở `Delivered`.
- **A2:** Admin duyệt trả hàng → xử lý hoàn kho, điểm, chi tiêu, hoàn tiền ở `UC-AD-04`.

**Luồng ngoại lệ**
- **E1 (bước 4):** Tài khoản quản trị (`SuperAdmin`/`AdminStaff`) cố tình gọi API tạo trả hàng → **HTTP `400`** (*"Chỉ khách hàng mới được tạo yêu cầu trả hàng."*).
- **E2 (bước 4):** Đơn chưa giao (`Pending`/`Paid`/`Confirmed`/`Shipping`/`Cancelled`/`Expired`) hoặc quá hạn 7 ngày → **HTTP `400`**.
- **E3 (bước 4):** Sản phẩm không thuộc đơn hoặc tổng số lượng đã yêu cầu vượt số lượng mua → **HTTP `400`**.
- **E4 (bước 2):** Thiếu lý do hoặc số lượng $\le 0$ → **HTTP `400`**.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Hiện tại `CreateReturnRequestBody` (`Program.cs:2005`) chỉ nhận text `Reason` và `Note`, chưa có trường upload ảnh/video minh chứng trả hàng nếu nghiệp vụ yêu cầu đính kèm ảnh thực tế. Ngoài ra `CreateReturnRequestCommandHandler` chưa tạo thông báo hoặc badge đẩy về cho Admin.

---

### UC-KH-14: Hội viên, mua lại và thông báo
- **Tác nhân:** Customer. **API:** `GET /api/membership/me`, `/api/membership/points`, `/api/membership/vouchers`, `PUT /api/membership/preferences`, `POST /api/membership/birthday-voucher`, `POST /api/membership/reorder/{orderId}`, `/api/notifications/*`, SignalR `/hubs/notifications`.

**Luồng chính (xem hạng và điểm)**
1. Customer mở `MembershipPage.tsx`.
2. `[BỔ SUNG TỪ CODE]` `GetMembershipQueryHandler` tự động chạy `SyncUserTierAsync` để đảm bảo `TotalSpent12m` và `MembershipTier` luôn khớp dữ liệu đơn hàng/hoàn trả mới nhất, sau đó trả hạng hiện tại, tổng chi tiêu 12 tháng, chi tiêu cần thêm để lên hạng kế tiếp, điểm khả dụng, điểm sắp hết hạn trong 30 ngày và lịch sử `PointTransactions` (`EARN`/`USE`/`REFUND`/`REVOKE`/`EXPIRED`/`ADMIN_ADJUST`).

**Luồng chính (nhận thông báo)**
1. Backend/Kafka phát sự kiện (đăng nhập, đăng ký, đặt hàng, thanh toán PayOS thành công, đánh giá mới).
2. `NotificationHub` đẩy sự kiện realtime `ReceiveNotification` hoặc `ReceiveOrderStatusUpdate` tới SignalR client ở Frontend.
3. Customer mở danh sách thông báo ở chuông Header (`GET /api/notifications`); bấm đọc gọi `PUT /api/notifications/{id}/read` hoặc `PUT /api/notifications/read-all`.

**Luồng thay thế**
- **A1:** Đổi voucher sinh nhật qua `POST /api/membership/birthday-voucher` (yêu cầu hạng Vàng trở lên, trong vòng 30 ngày quanh ngày sinh, mỗi năm 1 lần; ngày sinh bị khóa sửa lại trong 90 ngày sau khi cập nhật qua `/preferences`).
- **A2:** Mua lại 1 chạm — `POST /api/membership/reorder/{orderId}` đưa các sản phẩm còn bán và còn tồn kho của đơn cũ vào giỏ hiện tại, trả danh sách sản phẩm không mua được (nếu có).
- **A3:** Mất kết nối SignalR → thông báo đã lưu DB vẫn hiển thị đầy đủ khi tải lại trang qua `GET /api/notifications`.

**Luồng ngoại lệ**
- **E1 (A1):** Chưa đạt hạng Vàng, chưa đặt ngày sinh, không đúng khoảng thời gian sinh nhật hoặc đã nhận trong kỳ → HTTP `400` báo lý do cụ thể.
- **E2 (A2):** Sản phẩm của đơn cũ đã ẩn/xóa mềm hoặc hết hàng → bỏ qua dòng đó, liệt kê sản phẩm không thêm được; các dòng còn lại vẫn thêm vào giỏ.
- **E3:** Thông báo không thuộc người dùng → HTTP `404`.

---

## 4. Đặc tả use case — Trang quản trị Admin

Địa chỉ: `http://localhost:3001/admin` (mã nguồn `src/Admin/`). Menu gồm **12 mục chia 5 nhóm**: Tổng quan · Bán hàng (*Đơn hàng, Trả hàng, Khuyến mãi*) · Quản lý sản phẩm (*Sản phẩm, Danh mục, Đánh giá*) · Quản trị (*Khách hàng, Hội viên*) · Hệ thống (*Quản trị viên, Vai trò & Phân quyền, Nhật ký hệ thống*).

### Ngoại lệ chung & Cơ chế kiểm tra quyền (RBAC) `[BỔ SUNG TỪ CODE]`

- **EG-1:** Thiếu JWT, JWT không hợp lệ hoặc hết hạn → **HTTP `401`** (Admin UI hiển thị popup hết phiên không đóng được và chuyển về `/login`).
- **EG-2:** `Role = Customer`, tài khoản bị khóa (`IsLocked = true`), `TokenVersion` không khớp, hoặc `AdminRole` gán cho `AdminStaff` bị xóa/ngừng hoạt động (`IsActive = false`) → **HTTP `403`** (hoặc `401` khi thu hồi phiên).
- **EG-3:** Tài khoản `AdminStaff` không có quyền `XEM` (`view`) / `CHI TIẾT` (`detail`) / `THÊM MỚI` (`create`) / `CHỈNH SỬA` (`edit`) / `XÓA` (`delete`) trên phân hệ tương ứng → Backend trả **HTTP `403`** qua `AdminGuard.RequirePermissionAsync` / `RequireAnyPermissionAsync`; Admin UI (`AdminPage.tsx` `can()`, `canTab()`, `routeAllowed`) ẩn menu không có quyền, ẩn/vô hiệu hóa nút bấm thao tác không có quyền và chặn truy cập URL trực tiếp bằng màn `admin-no-permission`.

**Bảng đối chiếu kiểm tra quyền chi tiết trên các endpoint `/api/admin/*` `[BỔ SUNG TỪ CODE]`:**

| Nhóm API | Endpoint | Quyền kiểm tra tại Backend (`AdminGuard`) |
|---|---|---|
| Hồ sơ & Đổi mật khẩu | `GET/PUT /api/admin/profile`, `POST /api/admin/change-password` | `RequireSuperAdminAsync` (mọi `SuperAdmin`/`AdminStaff` đang hoạt động) |
| Tổng quan & Báo cáo | `GET /api/admin/dashboard`, `GET /api/admin/reports/revenue` | `RequirePermissionAsync("dashboard", "view")` |
| Upload ảnh | `POST /api/admin/upload` | `RequireAnyPermissionAsync` (`products:create/edit` hoặc `categories:create/edit`) |
| Sản phẩm | `GET /products`; `POST`; `PUT`; `DELETE` | `GET`: `products:view` / `promotions:create,edit` / `dashboard:view`; còn lại: `products:create` / `edit` / `delete` |
| Danh mục | `GET /categories`; `POST`; `PUT`; `DELETE` | `GET`: `categories:view` / `products:view,create,edit` / `promotions:create,edit`; còn lại: `categories:create` / `edit` / `delete` |
| Đơn hàng | `GET /orders`; `GET /orders/{id}`; `POST /status`, `/cancel` | `GET list`: `orders:view` / `dashboard:view`; `GET detail`: `orders:detail`; `status/cancel`: `orders:edit` |
| Trả hàng & Hoàn tiền | `GET /returns`; `POST /returns/{id}/resolve`, `/refunds/{id}/record` | `GET`: `returns:view` / `dashboard:view`; `resolve/record`: `returns:edit` |
| Khuyến mãi | `GET /promotions`; `GET /usage`; `POST`; `PUT`, `/activate`, `/disable`; `DELETE` | `promotions:view` (hoặc `dashboard:view` khi list) / `detail` / `create` / `edit` / `delete` |
| Đánh giá | `GET /evaluations`; `POST /reply`, `/visibility`; `DELETE` | `reviews:view` (hoặc `dashboard:view` khi list) / `edit` / `delete` |
| Khách hàng | `GET /customers`; `GET /customers/{id}`; `POST /lock`, `/unlock` | `GET list`: `customers:view` / `dashboard:view` *(xem `[CẦN SỬA CODE]` bên dưới)*; `detail`; `edit` |
| Hội viên | `GET /membership/config`; `PUT /config`, `POST /adjust-points` | `membership:view` / `membership:edit` |
| Vai trò & Quản trị viên | `/api/admin/roles/*`, `/api/admin/permissions`, `/accounts/{id}/role`, `/admin-users/*` | `admin_roles:view/detail/create/edit/delete` & `admin_users:view/create/edit` |
| Nhật ký hệ thống | `GET /api/admin/audit-log` | `RequirePermissionAsync("audit_logs", "view")` |

`[CẦN SỬA CODE]` Endpoint `GET /api/admin/customers` (`Program.cs:1475`) hiện cho phép `dashboard:view` để `Dashboard.tsx` tính thống kê khách mới và phân bổ hạng. Như vậy một `AdminStaff` có quyền *Tổng quan* nhưng không có quyền *Khách hàng* vẫn có thể gọi trực tiếp API này để đọc danh sách PII khách hàng. Nên đưa số liệu tổng hợp (số khách mới, phân bổ 4 hạng) vào `GET /api/admin/dashboard` và thu hẹp `GET /api/admin/customers` về chỉ `customers:view`.

---

### UC-AD-01: Đăng nhập và hồ sơ quản trị
- **Tác nhân:** `SuperAdmin`, `AdminStaff`. **API:** `POST /api/auth/login`, `GET`/`PUT /api/admin/profile`, `POST /api/admin/change-password`.

**Luồng chính**
1. Quản trị viên mở trang Admin (`http://localhost:3001`) và đăng nhập bằng email, mật khẩu (`UC-KH-02`).
2. `AdminPage.tsx` gọi `GET /api/admin/profile` để xác minh quyền quản trị.
3. Hệ thống kiểm tra JWT hợp lệ, `!IsLocked`, `TokenVersion` khớp, `Role` thuộc `SuperAdmin`/`Admin`/`AdminStaff` và `AdminRole` gán cho `AdminStaff` đang `IsActive = true`; trả về `role`, `adminRoleId`, `adminRoleCode`, `adminRoleName` và map `permissions`.
4. `[BỔ SUNG TỪ CODE]` Với `AdminStaff`, nếu vai trò không được cấp quyền xem *Tổng quan* (`dashboard`), `AdminPage.tsx:781` tự động chọn ngay **tab đầu tiên được cấp quyền** trong cùng batch render (không bị chớp màn hình từ chối) và ẩn toàn bộ menu/nhóm menu/nút bấm ngoài quyền.

**Luồng thay thế**
- **A1:** Quản trị viên cập nhật hồ sơ cá nhân (`AdminProfilePage.tsx`, `PUT /api/admin/profile`).
- **A2:** Đổi mật khẩu bằng `POST /api/admin/change-password` (khớp mật khẩu cũ, đạt `PasswordPolicy`, `TokenVersion++`).

**Luồng ngoại lệ**
- **E1 (bước 3):** `Role = Customer` → HTTP `403`, hiển thị trang từ chối vào Admin (`gate === 'forbidden'`).
- **E2 (bước 3):** Tài khoản quản trị bị khóa hoặc vai trò bị vô hiệu hóa / chưa gán vai trò → HTTP `403`, từ chối kèm lý do cụ thể.
- **E3 (A2):** Mật khẩu cũ sai hoặc mật khẩu mới yếu → HTTP `400`.

---

### UC-AD-02: Dashboard và báo cáo doanh thu
- **Tác nhân:** Admin có quyền `XEM` *"Tổng quan & Doanh thu"* (`dashboard:view`). **API:** `GET /api/admin/dashboard`, `GET /api/admin/reports/revenue?from=&to=`. **Giao diện:** `Dashboard.tsx`.

**Luồng chính**
1. Admin mở Tổng quan; mặc định chọn kỳ 30 ngày (`sessionStorage`).
2. Giao diện gọi song song `dashboard`, `reports/revenue` (kỳ hiện tại + kỳ trước `prevRange`) và các API danh sách tóm tắt (`orders`, `customers`, `promotions`, `evaluations`, `returns`, `products`).
3. Hệ thống trả 5 thẻ KPI: Doanh thu, Đơn hàng, Giá trị đơn trung bình (AOV), Khách hàng mới, Tỷ lệ hủy/trả hàng.
4. Giao diện hiển thị % tăng/giảm so với kỳ trước, biểu đồ diện tích Doanh thu/Số đơn, biểu đồ tròn đơn theo trạng thái, khối *Cần xử lý ngay*, Top sản phẩm bán chạy, Phân bổ hạng hội viên và Khuyến mãi đang chạy.

**Luồng thay thế**
- **A1:** Đổi kỳ nhanh (`Hôm nay`, `7 ngày`, `30 ngày`, `Tháng này`) hoặc `Tùy chọn` (`Từ ngày – Đến ngày` ≤ 365 ngày) rồi bấm Áp dụng.
- **A2:** Bật *Xem dạng bảng* cho biểu đồ doanh thu theo ngày/tuần/tháng (có phân trang 10 dòng/trang).
- **A3:** Dashboard tự động làm mới định kỳ mỗi 5 phút (`AUTO_REFRESH_MS`) khi tab đang mở và không rê chuột vào biểu đồ; bấm vào thẻ KPI/đơn/SP sẽ điều hướng sang tab tương ứng **chỉ khi vai trò của Admin có quyền xem tab đó** (`canView`).

**Luồng ngoại lệ**
- **E1:** Từ ngày lớn hơn Đến ngày hoặc khoảng > 365 ngày → thông báo lỗi inline, giữ nguyên kỳ đang xem.
- **E2:** Kỳ không có đơn → các KPI bằng `0`/`—`, biểu đồ hiển thị trạng thái rỗng; % so kỳ trước hiển thị `"—"` khi kỳ trước bằng `0`.
- **E3:** Một API lỗi → chỉ khối tương ứng hiện lỗi + nút Thử lại, các khối còn lại vẫn hiển thị bình thường.

---

### UC-AD-03: Quản lý đơn hàng và đổi trạng thái
- **Tác nhân:** Admin có quyền Đơn hàng (`orders:view/detail/edit`). **API:** `GET /api/admin/orders`, `GET /api/admin/orders/{id}`, `POST /api/admin/orders/{id}/status`, `POST /api/admin/orders/{id}/cancel`. **Xử lý:** `ChangeOrderStatusCommandHandler` (`AdminOrderFeatures.cs`), `OrderStateMachine` (`AdminGuard.cs`), `OrderDetailPage.tsx`.

**Luồng chính**
1. Admin mở danh sách đơn, tìm theo mã đơn/tên/email (debounce 300ms, hỗ trợ không dấu), lọc nhóm trạng thái, phân trang 10 dòng/trang.
2. Admin mở chi tiết đơn (`OrderDetailPage.tsx`) xem sản phẩm, địa chỉ, thanh toán và lịch sử trạng thái.
3. Admin (có quyền `orders:edit`) chọn trạng thái đích hợp lệ từ `ALLOWED_NEXT` (ví dụ `Pending` → `Confirmed` → `Preparing` → `Shipping` → `Delivered` → `Completed`).
4. `[BỔ SUNG TỪ CODE]` Hệ thống kiểm tra chặn **Admin không được chuyển sang `ReturnRequested`** (`AdminOrderFeatures.cs:137`), kiểm tra `OrderStateMachine.CanTransition(from, to)` và bắt buộc thông tin vận chuyển nếu chuyển sang `Shipping`.
5. Hệ thống đổi trạng thái đơn, ghi `OrderStatusHistories`; nếu sang `Completed` thì chạy `OrderCompletion.ApplyCompletionAsync` (cộng điểm & tự nâng hạng hội viên); ở `Program.cs` ghi `AuditLogs`.

**Luồng thay thế**
- **A1 (bước 3, chuyển `Shipping`):** Admin bắt buộc nhập `Carrier` (đơn vị vận chuyển) và `TrackingCode` (6–30 ký tự).
- **A2 (giao xong COD → `Delivered`):** Hệ thống tự ghi nhận `PaymentTransaction` (`PAID_COD_DELIVERED`) và lưu `DeliveredAt`.
- **A3:** Admin gửi kèm ghi chú nội bộ (`InternalNote`).
- **A4:** Admin hủy đơn trước `Shipping` qua `POST .../cancel` (bắt buộc nhập lý do) → hoàn kho, gọi `ReleaseOrderBenefitsAsync`, trạng thái `Cancelled`.

**Luồng ngoại lệ**
- **E1 (bước 4):** `[BỔ SUNG TỪ CODE]` Admin gửi yêu cầu chuyển đơn sang `ReturnRequested` → **HTTP `400`** (*"Chỉ khách hàng mới được tạo yêu cầu trả hàng. Quản trị viên chỉ duyệt hoặc từ chối tại mục Trả hàng."*).
- **E2 (bước 4):** Chuyển trạng thái không hợp lệ theo máy trạng thái → **HTTP `400`**.
- **E3 (A1):** Thiếu `Carrier` hoặc `TrackingCode` ngoài 6–30 ký tự → **HTTP `400`**.
- **E4 (bước 3):** Đơn đã ở trạng thái cuối (`Completed`, `Cancelled`, `Expired`) → nút đổi trạng thái bị vô hiệu hóa và API từ chối.

**Máy trạng thái đơn hàng thực tế (`OrderStateMachine.Allowed` + guard tại `AdminOrderFeatures.cs`):**

| Từ | Được chuyển sang | Ghi chú thực tế |
|---|---|---|
| `Pending` | `Paid`, `Confirmed`, `Expired`, `Cancelled` | `Paid` do webhook PayOS; `Confirmed` khi Admin xác nhận COD; `Expired` do worker sau 15 phút; `Cancelled` khi hủy |
| `Paid` | `Confirmed`, `Preparing`, `Cancelled` | Admin xử lý hoặc hủy |
| `Confirmed` | `Preparing`, `Shipping`, `Cancelled` | Admin xử lý hoặc hủy |
| `Preparing` | `Shipping`, `Cancelled` | Admin giao vận chuyển hoặc hủy |
| `Shipping` | `Delivered` | Bắt buộc `Carrier`, `TrackingCode` khi vào `Shipping` |
| `Delivered` | `Completed` (Admin & Khách); `ReturnRequested` (**CHỈ Khách** qua `UC-KH-13`) | `[BỔ SUNG TỪ CODE]` `OrderDetailPage.tsx` và `ChangeOrderStatusCommandHandler` đều chặn Admin chuyển sang `ReturnRequested` |
| `Completed` | `ReturnRequested` (**CHỈ Khách** trong 7 ngày qua `UC-KH-13`) | Khách vẫn được trả hàng trong 7 ngày sau khi hoàn tất; không cho chuyển thẳng trạng thái khác |
| `ReturnRequested` | `Delivered`, `Completed`, `Cancelled` | Thực hiện duy nhất qua `UC-AD-04` (`ResolveReturnRequestCommandHandler`) |
| `Cancelled`, `Expired` | *(cuối)* | Không chuyển tiếp |

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `AdminGuard.cs:146`, `OrderStateMachine.Allowed[OrderStatus.Delivered]` vẫn còn liệt kê `OrderStatus.ReturnRequested` (hiện được chặn riêng ở `ChangeOrderStatusCommandHandler`, nhưng nên tách rõ khỏi bảng chuyển của Admin để tránh nhầm lẫn).
- `[CẦN SỬA CODE]` `ChangeOrderStatusCommandHandler` và `AdminCancelOrderCommandHandler` (`AdminOrderFeatures.cs`) chưa tạo bản ghi `Notifications` và chưa đẩy SignalR `ReceiveOrderStatusUpdate` khi Admin đổi trạng thái/hủy đơn.
- `[CẦN SỬA CODE]` `AdminCancelOrderCommandHandler` (`AdminOrderFeatures.cs:255`) khi hủy đơn `Paid` chỉ ghi chú trong lịch sử đơn mà chưa tạo dòng `RefundRecords` (`PendingRefund`).

---

### UC-AD-04: Duyệt trả hàng và ghi nhận hoàn tiền
- **Tác nhân:** Admin có quyền Trả hàng & Hoàn tiền (`returns:view/detail/edit`). **API:** `GET /api/admin/returns`, `POST /api/admin/returns/{id}/resolve`, `POST /api/admin/refunds/{id}/record`. **Xử lý:** `ResolveReturnRequestCommandHandler`, `RecordRefundCommandHandler` (`OrderActions.cs`), `ReturnDetailPage` (`EntityPages.tsx`).

**Luồng chính (duyệt trả hàng)**
1. Admin mở danh sách hoặc chi tiết yêu cầu trả hàng (`Pending`), xem lý do và ghi chú của khách.
2. Admin (có quyền `returns:edit`) chọn **Duyệt** (`Approve = true`).
3. Trong một Database Transaction, hệ thống kiểm tra yêu cầu đang ở `Pending`, hoàn `Product.Stock += ret.Quantity`, tạo `RefundRecords` với `Status = "PendingRefund"`, và xác định trả toàn bộ (`isFullReturn`) hay một phần:
   - Nếu trả toàn bộ: chuyển đơn sang `Cancelled`.
   - `[BỔ SUNG TỪ CODE]` Nếu trả một phần: trả đơn về trạng thái trước (`Completed` nếu có `CompletedAt`, ngược lại `Delivered`).
4. Hệ thống trừ điểm đã cộng tương ứng theo tỉ lệ (`RevokeEarnedPointsAsync`); nếu `isFullReturn`, gọi `ReleaseOrderBenefitsAsync` hoàn điểm đã dùng và nhả lượt voucher.
5. `[BỔ SUNG TỪ CODE]` Hệ thống gọi `MembershipService.SyncUserTierAsync(_db, customer, ct, allowDowngrade: true)` để trừ giá trị hoàn trả khỏi `TotalSpent12m` và điều chỉnh lại hạng hội viên tương ứng.
6. Ở `Program.cs` ghi `AuditLogs` (`ADMIN_RESOLVE_RETURN`).
7. Sau khi chuyển tiền hoàn ngoài hệ thống, Admin bấm **Ghi nhận đã hoàn tiền**, nhập mã giao dịch (3–100 ký tự) gọi `POST /api/admin/refunds/{id}/record` → `RefundRecord` sang `Refunded` kèm `TransactionCode`, `RefundedAt`, ghi `AuditLogs`.

**Luồng thay thế**
- **A1 (bước 2):** Admin **Từ chối** (`Approve = false`, bắt buộc nhập lý do) → `ReturnRequest` sang `Rejected`; `[BỔ SUNG TỪ CODE]` đơn quay về `Completed` (nếu đã từng hoàn tất) hoặc `Delivered`, không hoàn kho hay hoàn tiền.

**Luồng ngoại lệ**
- **E1 (bước 2):** Yêu cầu đã xử lý trước đó → **HTTP `400`**.
- **E2 (bước 4):** Điểm đã cộng trước đó đã tiêu hết hoặc còn một phần → `RevokeEarnedPointsAsync` chỉ thu hồi tối đa `RemainingPoints` hiện có, giữ số dư không âm.
- **E3 (bước 7):** Ghi nhận hoàn tiền trùng hoặc mã giao dịch ngoài `3..100` ký tự → **HTTP `400`**, không ghi đè lần hai.
- **E4 (bước 3–5):** Lỗi giữa chừng → rollback toàn bộ transaction.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `OrderActions.cs:224`, `refundAmount = item.UnitPrice * ret.Quantity` đang tính theo đơn giá niêm yết trước giảm giá/voucher/điểm thay vì khấu trừ theo tỷ lệ thực trả của đơn hàng.
- `[CẦN SỬA CODE]` `ResolveReturnRequestCommandHandler` và `RecordRefundCommandHandler` hiện chưa gửi bản ghi `Notifications` hay SignalR cho Customer khi Admin duyệt/từ chối/hoàn tiền xong.

---

### UC-AD-05: Tạo và chỉnh sửa khuyến mãi
- **Tác nhân:** Admin có quyền Khuyến mãi (`promotions:view/create/edit`). **API:** `GET /api/admin/promotions`, `POST /api/admin/promotions`, `PUT /api/admin/promotions/{id}`. **Xử lý:** `CreatePromotionCommandHandler`, `UpdatePromotionCommandHandler` (`AdminPromotionFeatures.cs`). **Giao diện:** `PromoForm` (`AdminForms.tsx`), `PromoPages.tsx`.

**Luồng chính (tạo mới)**
1. Admin có quyền `promotions:create` mở trang `/promotions/new`, nhập mã, mô tả, loại giảm (`Percentage`/`Fixed`/`FreeShip`), `DiscountValue`, `MaxDiscountAmount`, `MinOrderAmount`, `MaxUses`, `MaxUsesPerUser`, `MinTier`, phạm vi (`All`/`Category`/`Product`), ngày bắt đầu và hết hạn.
2. `CreatePromotionCommandValidator` kiểm tra định dạng mã (`^[A-Za-z0-9_-]{3,50}$`), giá trị giảm $> 0$ (nếu `%` thì `1..100`), ngày kết thúc hợp lệ.
3. Hệ thống chuẩn hóa mã viết hoa (`ToUpperInvariant`), kiểm tra mã chưa tồn tại.
4. Hệ thống lưu `Vouchers` ở trạng thái **`Draft` (`IsActive = false`)** và ghi `AuditLogs`.

**Luồng thay thế**
- **A1:** Sửa khuyến mãi `Draft` → cho phép sửa `Description`, `MinOrderAmount`, `MaxDiscountAmount`, `ExpiryDate`, `MaxUses`, `DiscountValue`.
- **A2:** Sửa khuyến mãi đang `Active` → chỉ cho phép **tăng** `MaxUses` hoặc **kéo dài** `ExpiryDate` (bảo vệ quyền lợi khách đang đặt hàng).
- **A3:** Lọc danh sách theo trạng thái (`Draft`/`Active`/`Disabled`/`Expired`), tìm kiếm theo mã/mô tả.

**Luồng ngoại lệ**
- **E1 (bước 2):** `Percentage` ngoài `1..100`, ngày hết hạn trước ngày bắt đầu hoặc quá khứ, giá trị âm → **HTTP `400`**.
- **E2 (bước 3):** Mã trùng (không phân biệt hoa thường) → **HTTP `400`**.
- **E3 (A2):** Giảm `MaxUses` hoặc rút ngắn `ExpiryDate` khi đang `Active` → **HTTP `400`**.
- **E4 (A1):** Sửa khuyến mãi đã `Expired` → **HTTP `400`**.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `AdminPromotionFeatures.cs:215`, nhánh `else` của `UpdatePromotionCommandHandler` gộp cả trạng thái `Disabled` vào cùng quy tắc hạn chế như `Active` (chỉ cho tăng `MaxUses`/kéo dài `ExpiryDate`). Ngoài ra giao diện Admin (`AdminPage.tsx:3589`) chỉ hiện nút Sửa với mã `Draft`. Nếu nghiệp vụ cần Admin sửa mô tả/mức giảm khi mã tạm tắt mà chưa ai dùng, cần tách nhánh riêng cho `Disabled`.

---

### UC-AD-06: Kích hoạt, tắt khẩn cấp, xóa khuyến mãi và xem lịch sử dùng
- **Tác nhân:** Admin có quyền Khuyến mãi (`promotions:detail/edit/delete`). **API:** `POST /api/admin/promotions/{id}/activate`, `POST .../disable`, `DELETE .../{id}`, `GET .../usage`.

**Luồng chính (kích hoạt)**
1. Admin có quyền `promotions:edit` gạt công tắc kích hoạt một mã `Draft` (hoặc `Disabled`).
2. `ActivatePromotionCommandHandler` kiểm tra mã không ở `Expired` và `ExpiryDate` chưa quá thời điểm hiện tại.
3. Hệ thống đặt `Status = "Active"`, `IsActive = true`, xóa `DisabledReason` và ghi `AuditLogs`.

**Luồng thay thế**
- **A1 (tắt khẩn cấp):** Với mã `Active`, bấm gạt tắt, xác nhận hệ thống đặt `Status = "Disabled"`, `IsActive = false`, lưu `DisabledReason` (bắt buộc) và ghi `AuditLogs`; các đơn đã đặt thành công trước đó vẫn giữ nguyên giảm giá.
- **A2 (xóa cứng khuyến mãi — `[BỔ SUNG TỪ CODE]`):** `DeletePromotionCommandHandler` (`AdminPromotionFeatures.cs:248-260`) và UI `AdminPage.tsx` cho phép **xóa cứng bất kể trạng thái (`Draft`/`Active`/`Disabled`/`Expired`) với điều kiện mã chưa từng phát sinh đơn hàng áp dụng**: kiểm tra đồng thời `voucher.UsedCount == 0`, không có bản ghi `PromotionUsages` và không có `Orders` nào gắn `VoucherCode`/`FreeShipVoucherCode` trùng mã.
- **A3 (xem lịch sử sử dụng):** Với quyền `promotions:detail`, mở `/promotions/:code/usages` gọi `GET /api/admin/promotions/{id}/usage` (join `PromotionUsages`, `Users`, `Orders`) hiển thị mã đơn, email khách, số tiền giảm, thời gian dùng; hỗ trợ tìm kiếm/lọc ngày ở client và phân trang.

**Luồng ngoại lệ**
- **E1 (bước 2):** Mã đã quá hạn hoặc `Expired` → **HTTP `400`**, không kích hoạt.
- **E2 (A1):** Thiếu `Reason` khi tắt → **HTTP `400`**.
- **E3 (A2):** `[BỔ SUNG TỪ CODE]` Mã đã phát sinh ít nhất 1 đơn hàng áp dụng (`UsedCount > 0` hoặc tồn tại trong `PromotionUsages`/`Orders`) → **HTTP `400`** (*"Khuyến mãi đã phát sinh đơn hàng áp dụng nên không thể xóa. Vui lòng sử dụng chức năng Tắt / Ngừng hoạt động để bảo toàn dữ liệu đối soát."*). Admin UI chuyển hướng sang hộp thoại xác nhận tắt khuyến mãi.
- **E4:** Kích hoạt mã đang `Active` → **HTTP `400`**.

**Vòng đời khuyến mãi:** `Draft` → `Active` (kích hoạt); `Active` ↔ `Disabled` (tắt khẩn cấp / kích hoạt lại nếu chưa hết hạn); `Active` → `Expired` (hết hạn); bất kỳ trạng thái nào nhưng **chưa có đơn áp dụng (`0` lượt)** → cho phép xóa cứng.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` `ListPromotionUsageQueryHandler` (`AdminPromotionFeatures.cs:263`) chưa trả về 2 trường `OrderTotalAmount` và `OrderStatus` nên trang `PromoUsagesPage.tsx` đang phải hiển thị `"—"` cho 2 cột này.

---

### UC-AD-07: Quản lý sản phẩm
- **Tác nhân:** Admin có quyền Sản phẩm (`products:view/detail/create/edit/delete`). **API:** `GET`/`POST`/`PUT`/`DELETE /api/admin/products`, `POST /api/admin/upload`. **Xử lý:** `CreateProductCommandHandler`, `UpdateProductCommandHandler`, `DeleteProductCommandHandler` (`AdminFeatures.cs`). **Giao diện:** `ProductPages.tsx`, `ProductForm` (`AdminForms.tsx`).

**Luồng chính (thêm/sửa sản phẩm)**
1. Admin mở form full page (2 cột: Thông tin cơ bản, Mô tả, Hình ảnh & Giá, tồn kho, Trạng thái).
2. Khi tải ảnh lên qua `POST /api/admin/upload`, Backend kiểm tra dung lượng $\le 5\text{MB}$ và **magic bytes** thật của file (PNG, JPEG, WebP, GIF, AVIF), lưu vào `/app/uploads` và trả URL tuyệt đối (`http://localhost:5000/uploads/...`).
3. Admin nhập tên (3–120 ký tự), danh mục đang hoạt động, giá bán ($> 0$), `[BỔ SUNG TỪ CODE]` giá gốc ($>= \text{giá bán}$, cho phép nhập giá gốc bằng giá bán), tồn kho ($\ge 0$) và bấm Lưu.
4. Hệ thống lưu vào `Products` (giá trị `ImagesJson`, `ImageUrl`) và ghi `AuditLogs`. Khi Docker khởi động lại, `DbInitializer` có cơ chế **không ghi đè dữ liệu Admin đã sửa** (`"Cosmetics catalog already initialized"`).

**Luồng thay thế**
- **A1:** Bật/tắt hiển thị nhanh trên bảng qua `StatusSwitch` (`IsActive`).
- **A2:** `[BỔ SUNG TỪ CODE]` Xóa sản phẩm (`DeleteProductCommandHandler`): trong code hiện tại luôn thực hiện **xóa mềm** (`IsActive = false`, `IsDeleted = true`) để giữ toàn vẹn lịch sử mọi đơn hàng cũ, thay vì phân biệt xóa cứng/xóa mềm.

**Luồng ngoại lệ**
- **E1 (bước 4):** Giá $\le 0$, giá gốc $<$ giá bán, tồn kho âm, thiếu tên hoặc thiếu danh mục → **HTTP `400`**.
- **E2 (bước 2):** File không khớp magic bytes ảnh hợp lệ hoặc $> 5\text{MB}$ → **HTTP `400`**.
- **E3 (sửa):** Giảm `Stock` xuống thấp hơn `ReservedStock` hiện tại → **HTTP `400`** để không phá vỡ các đơn PayOS đang giữ chỗ.
- **E4 (bước 4):** Danh mục không tồn tại hoặc đang ẩn (`!IsActive`) → **HTTP `400`**.

---

### UC-AD-08: Quản lý danh mục
- **Tác nhân:** Admin có quyền Danh mục (`categories:*`). **API:** `/api/admin/categories` (`GET`/`POST`/`PUT`/`DELETE`). **Giao diện:** `AdminPage.tsx`, `CategoryForm` (`AdminForms.tsx`).

**Luồng chính**
1. Admin thêm/sửa danh mục gồm: Tên (2–150 ký tự), Slug (tự sinh nếu trống), Mô tả, `SortOrder`, `IsActive`, và `[BỔ SUNG TỪ CODE]` `IconUrl` (tải qua `/api/admin/upload`).
2. Hệ thống kiểm tra trùng Slug, lưu `Categories`, đếm số sản phẩm chưa bị xóa mềm trong danh mục và ghi `AuditLogs`.

**Luồng thay thế**
- **A1:** Ẩn danh mục (`IsActive = false`) → danh mục ẩn khỏi thanh danh mục Website khách.

**Luồng ngoại lệ**
- **E1:** Xóa danh mục vẫn còn sản phẩm chưa xóa mềm → **HTTP `400`** (*"Không thể xóa danh mục đang có sản phẩm..."*).
- **E2:** Slug trùng hoặc tên trống → **HTTP `400`**.

---

### UC-AD-09: Quản lý đánh giá
- **Tác nhân:** Admin có quyền Đánh giá (`reviews:view/detail/edit/delete`). `[BỔ SUNG TỪ CODE]` **Admin không có quyền tạo đánh giá sản phẩm mới** (chỉ `Customer` đã mua hàng mới được đánh giá ở UC-KH-06).
- **API:** `GET /api/admin/evaluations`, `POST /api/admin/evaluations/{id}/reply`, `POST /api/admin/evaluations/{id}/visibility`, `DELETE /api/admin/evaluations/{id}` (`AdminEvaluationFeatures.cs`). **Giao diện:** `AdminPage.tsx`, `ReviewDetailPage` (`EntityPages.tsx`).

**Luồng chính (Xem, Phản hồi và Kiểm duyệt ẩn/hiện)**
1. Admin mở mục *Đánh giá*, lọc theo số sao hoặc tìm tự động (debounce 300ms) theo tên sản phẩm, khách hàng, nội dung; bảng hiển thị thêm badge `Đã ẩn` và `Đã phản hồi`.
2. Admin mở trang chi tiết đánh giá (`/reviews/:id`, yêu cầu `reviews:detail`) xem toàn bộ nội dung, số sao, trạng thái hiển thị và phản hồi hiện có.
3. `[BỔ SUNG TỪ CODE]` **Phản hồi đánh giá** (yêu cầu `reviews:edit`): Admin nhập nội dung phản hồi ($\le 1000$ ký tự) gửi `POST /api/admin/evaluations/{id}/reply` → lưu `AdminReply`, `AdminRepliedAt` và ghi `AuditLogs` (`ADMIN_REPLY_EVALUATION`).
4. `[BỔ SUNG TỪ CODE]` **Ẩn / Hiển thị lại kiểm duyệt** (yêu cầu `reviews:edit`): Admin bấm *"Ẩn đánh giá"* hoặc *"Hiển thị lại"* gửi `POST /api/admin/evaluations/{id}/visibility` (`{ isHidden }`) → cập nhật `IsHidden`, **tự động tính lại `Product.Rating` và `Product.ReviewCount` chỉ trên các đánh giá `!IsHidden`**, và ghi `AuditLogs` (`ADMIN_HIDE_EVALUATION` / `ADMIN_SHOW_EVALUATION`). Đánh giá bị ẩn không hiển thị trên Website khách hàng (`GET /api/products/{id}`).

**Luồng thay thế**
- **A1 (Xóa vĩnh viễn):** Với quyền `reviews:delete`, Admin chọn *Xóa đánh giá* và xác nhận ở `ConfirmDialog` → gọi `DELETE /api/admin/evaluations/{id}`, xóa khỏi DB, tính lại điểm trung bình từ các đánh giá `!IsHidden` và ghi `AuditLogs`.

**Luồng ngoại lệ**
- **E1 (bước 3):** Nội dung phản hồi rỗng hoặc $> 1000$ ký tự → **HTTP `400`**.
- **E2 (A1):** Admin hủy xác nhận ở hộp thoại → không xóa.
- **E3 (bước 3, 4, A1):** Đánh giá không tồn tại (đã bị xóa trước đó) → **HTTP `400`/`404`**.

---

### UC-AD-10: Quản lý khách hàng
- **Tác nhân:** Admin có quyền Khách hàng (`customers:view/detail/edit`). **API:** `GET /api/admin/customers`, `GET /api/admin/customers/{id}`, `POST /api/admin/customers/{id}/lock`, `POST /api/admin/customers/{id}/unlock`. **Xử lý:** `ListCustomersQueryHandler`, `LockCustomerCommandHandler`, `UnlockCustomerCommandHandler`.

**Luồng chính (xem & khóa tài khoản)**
1. Admin mở mục *Khách hàng* (chỉ hiển thị `Role = Customer`, tìm kiếm theo tên/email/SĐT, lọc theo hạng và trạng thái).
2. Admin xem chi tiết hồ sơ khách hàng, chi tiêu 12 tháng, điểm khả dụng và 10 đơn hàng gần nhất.
3. Khi cần khóa tài khoản, Admin (có quyền `customers:edit`) gạt công tắc khóa và nhập lý do (bắt buộc).
4. Hệ thống đặt `IsLocked = true`, `TokenVersion++` (hủy ngay mọi JWT đang hoạt động của khách) và ghi `AuditLogs`.

**Luồng thay thế**
- **A1:** Mở khóa tài khoản → `IsLocked = false`, khách đăng nhập lại bình thường.

**Luồng ngoại lệ**
- **E1:** ID thuộc tài khoản quản trị → không hiển thị ở danh sách Khách hàng, trả `404`.
- **E2:** Thiếu lý do khi khóa → **HTTP `400`**.
- **E3:** Khóa tài khoản đã khóa hoặc mở khóa tài khoản đang hoạt động → **HTTP `400`**, giữ nguyên trạng thái.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `AdminPage.tsx:2154` (`saveCustomer`), giao diện Admin có route `/customers/:code/edit` gọi `PUT /api/admin/customers/{id}` để cập nhật `FullName`, `PhoneNumber`, `Address` của khách, **nhưng Backend (`Program.cs`) hiện chưa định nghĩa endpoint `PUT /api/admin/customers/{id}`** nên thao tác lưu sửa thông tin khách trên UI sẽ gặp lỗi HTTP `405`. Cần bổ sung endpoint này ở Backend (kèm quyền `customers:edit` và `AuditLog`) hoặc chuyển form `/customers/:code` về chế độ chỉ xem nếu nghiệp vụ không cho Admin sửa hồ sơ khách.

---

### UC-AD-11: Cấu hình hội viên và điều chỉnh điểm
- **Tác nhân:** Admin có quyền Hội viên (`membership:view/edit`). **API:** `GET`/`PUT /api/admin/membership/config`, `POST /api/admin/membership/{userId}/adjust-points`.

**Luồng chính (cấu hình ngưỡng hạng)**
1. Admin mở tab *Hội viên*, chỉnh ngưỡng chi tiêu 12 tháng (`MinSpent`), `SpendPerPoint`, % tối đa dùng điểm (`MaxPointsPercent`) và ngưỡng freeship (`FreeShipThreshold`) cho 4 hạng (`Member`, `Silver`, `Gold`, `Diamond`).
2. Hệ thống kiểm tra ngưỡng chi tiêu tăng dần theo đúng thứ tự `Member → Silver → Gold → Diamond`, giá trị không âm và % thuộc `0..100`.
3. `[BỔ SUNG TỪ CODE]` Sau khi lưu `MembershipTierConfigs` và ghi `AuditLogs`, `UpdateMembershipConfigCommandHandler` **chạy ngay `MembershipService.SyncUserTierAsync(..., allowDowngrade: true)` cho toàn bộ tài khoản `Customer`** để tự động cập nhật hạng hội viên theo ngưỡng mới ngay lập tức.

**Luồng thay thế**
- **A1:** Cộng hoặc trừ điểm thủ công cho một khách hàng ($\neq 0$, $|\Delta| \le 1.000$ điểm/lần, bắt buộc lý do) → hệ thống cập nhật FIFO bảng `PointTransactions` (`Type = "ADMIN_ADJUST"`, cộng có hạn 12 tháng) và ghi `AuditLogs`.

**Luồng ngoại lệ**
- **E1 (bước 2):** Ngưỡng chi tiêu không tăng dần, `SpendPerPoint <= 0`, hoặc % ngoài `0..100` → **HTTP `400`**.
- **E2 (A1):** Trừ vượt quá số điểm khả dụng hiện có, nhập email không phải `Customer`, hoặc thiếu lý do → **HTTP `400`**.

**Ghi chú đối chiếu code:**
- `[CẦN SỬA CODE]` Tại `AdminPromotionFeatures.cs:372` và chú thích UI ở `AdminPage.tsx:3838`, thông báo trả về vẫn ghi *"thay đổi chỉ áp dụng cho đơn phát sinh sau thời điểm sửa"* trong khi thực tế handler đã tự động tính lại và nâng/hạ hạng ngay cho tất cả khách hàng hiện có (`SyncUserTierAsync`). Cần cập nhật lại câu thông báo cho khớp với hành vi thực tế.

---

### UC-AD-12: Quản lý vai trò và phân quyền (RBAC)
- **Tác nhân:** Admin có quyền Vai trò & Phân quyền (`admin_roles:view/detail/create/edit/delete`). **API:** `GET`/`POST`/`PUT`/`DELETE /api/admin/roles`, `GET /api/admin/roles/{id}`. **Xử lý:** `Create`/`Update`/`DeleteAdminRoleCommandHandler` (`AdminRbacFeatures.cs`). **Giao diện:** `RolesListSection`, `RoleFormPage` (`RolesPages.tsx`).

**Luồng chính**
1. Admin mở *Vai trò & Phân quyền* → bấm *Thêm mới* (`/roles/new`).
2. Admin nhập ID vai trò (`Code`, `2–50` ký tự), Tên vai trò (`2–120` ký tự), trạng thái Hoạt động, Mô tả.
3. Admin tick ma trận 5 cột `XEM | CHI TIẾT | THÊM MỚI | CHỈNH SỬA | XÓA` trên **12 phân hệ / 5 nhóm (`AdminRbacCatalog.Groups`)**:
   - *Quản trị hệ thống*: Quản trị viên (`admin_users`), Vai trò & Phân quyền (`admin_roles`), Nhật ký hoạt động (`audit_logs`).
   - *Bán hàng*: Đơn hàng (`orders`), Trả hàng & Hoàn tiền (`returns`), Khuyến mãi (`promotions`).
   - *Quản lý sản phẩm*: Sản phẩm (`products`), Danh mục (`categories`), Đánh giá (`reviews` — `[BỔ SUNG TỪ CODE]` đã đủ `view`, `detail`, `edit`, `delete`).
   - *Quản trị khách hàng*: Khách hàng (`customers`), Hội viên (`membership`).
   - *Thống kê*: Tổng quan & Doanh thu (`dashboard`).
4. Hệ thống chuẩn hóa danh sách quyền hợp lệ, lưu `AdminRoles.PermissionsJson` và ghi `AuditLogs`.

**Luồng thay thế**
- **A1:** Sửa ma trận hoặc trạng thái vai trò → toàn bộ `AdminStaff` đang giữ vai trò đó tự động tăng `TokenVersion++` để nhận quyền mới ở phiên đăng nhập lại.
- **A2:** Vô hiệu hóa vai trò (`IsActive = false`) → mọi tài khoản `AdminStaff` giữ vai trò này bị chặn HTTP `403`.

**Luồng ngoại lệ**
- **E1 (bước 4):** `Code` trùng hoặc sai định dạng, tên trống → **HTTP `400`**.
- **E2:** Xóa hoặc khóa `ROLE_SUPERADMIN` (`IsSystem = true`) → **HTTP `400`**, từ chối.
- **E3:** Xóa vai trò đang có quản trị viên được gán → **HTTP `400`**.
- **E4 (bước 3):** Tại Backend (`AdminGuard.RequireAnyPermissionAsync`), nếu chỉ tick `edit`/`detail`/`create`/`delete` mà không tick `view`, hệ thống vẫn coi phân hệ có quyền `view` cơ bản khi tồn tại ít nhất 1 action trong phân hệ; tại UI `RoleFormPage` hỗ trợ chọn tự động hoặc bỏ chọn từng ô.

---

### UC-AD-13: Quản lý quản trị viên
- **Tác nhân:** Admin có quyền Quản trị viên (`admin_users:view/create/edit`). **API:** `GET`/`POST /api/admin/admin-users`, `PUT /api/admin/admin-users/{id}`. **Xử lý:** `CreateAdminUserCommandHandler`, `UpdateAdminUserCommandHandler`. **Giao diện:** `AdminUsersSection`.

**Luồng chính**
1. Admin mở tab *Quản trị viên* (chỉ hiển thị tài khoản `SuperAdmin`, `Admin`, `AdminStaff`, tuyệt đối không lẫn `Customer`), chọn *Thêm quản trị viên mới*.
2. Nhập email, họ tên, SĐT, mật khẩu (đạt `PasswordPolicy`), chọn vai trò từ `AdminRoles` đang hoạt động.
3. Hệ thống tạo `Users` với `Role = "AdminStaff"` (hoặc `"SuperAdmin"` nếu gán `ROLE_SUPERADMIN`), gắn `AdminRoleId` và ghi `AuditLogs`.

**Luồng thay thế**
- **A1:** Đổi vai trò quản trị viên hoặc khóa/mở khóa (`PUT /api/admin/admin-users/{id}`) → tự động `TokenVersion++` để thu hồi phiên cũ ngay lập tức.

**Luồng ngoại lệ**
- **E1:** Tự khóa hoặc tự hạ vai trò chính tài khoản đang đăng nhập → **HTTP `400`**.
- **E2:** Hạ cấp hoặc khóa tài khoản `SuperAdmin` hoạt động cuối cùng → **HTTP `400`**.
- **E3:** Email trùng, mật khẩu yếu, hoặc `AdminRoleId` không tồn tại / ngừng hoạt động → **HTTP `400`**.

---

### UC-AD-14: Nhật ký hệ thống (AuditLog)
- **Tác nhân:** Admin có quyền `audit_logs:view`. **API:** `GET /api/admin/audit-log`. **Xử lý:** `AdminGuard.WriteAuditAsync(...)`, `ListAuditLogQueryHandler`.

**Luồng chính**
1. Mỗi thao tác nhạy cảm (tạo/sửa/xóa sản phẩm, danh mục, khuyến mãi, đổi trạng thái/hủy đơn, duyệt trả/hoàn tiền, phản hồi/ẩn/xóa đánh giá, khóa/mở khách, cập nhật cấu hình/điểm hội viên, sửa vai trò/quản trị viên) gọi `AdminGuard.WriteAuditAsync` lưu 1 dòng vào `AuditLogs`: `[BỔ SUNG TỪ CODE]` **`ActorId`, `ActorEmail`, `Action`, `EntityType`, `EntityId`, `OldValueJson`, `NewValueJson`, `IpAddress`, `CreatedAt`**.
2. Admin mở tab *Nhật ký hệ thống*, lọc theo từ khóa hành động/email, khoảng `Từ ngày – Đến ngày` và phân trang.

**Luồng ngoại lệ**
- **E1:** Admin không có quyền `audit_logs:view` → **HTTP `403`**.
- **E2:** Nhật ký chỉ đọc; hoàn toàn không có API chỉnh sửa hay xóa.
- `[CẦN SỬA CODE]` Lưu ý trong code thực tế (`AdminGuard.WriteAuditAsync` và `Program.cs`): `WriteAuditAsync` được gọi **sau khi** `mediator.Send` đã commit giao dịch nghiệp vụ và nằm trong khối `try/catch` nuốt lỗi (`"Audit log không được làm hỏng nghiệp vụ chính"`). Do đó, nếu ghi log thất bại, thao tác nghiệp vụ **không bị rollback** (khác với mô tả rollback ở phiên bản nháp trước).

---

## 5. Mô hình dữ liệu và danh mục API

### 5.1. Quan hệ giữa các thực thể cốt lõi

- `AdminRoles` `1–n` `Users` (gán cho quản trị viên qua `AdminRoleId`); `Users` `1–n` `UserAddresses`, `UserExternalIdentities`, `Notifications`, `Orders`, `PointTransactions`, `Evaluations`, `ReturnRequests`, `PasswordResetCodes`; `Users` `1–1` `Carts`.
- `Categories` `1–n` `Products`; `Carts` `1–n` `CartItems` (mỗi dòng trỏ tới `Products`).
- `Orders` `1–n` `OrderItems`, `OrderStatusHistories`, `PaymentTransactions`, `PromotionUsages`, `ReturnRequests`, `Evaluations` (`[BỔ SUNG TỪ CODE]` qua `Evaluation.OrderId`); `Vouchers` `1–n` `PromotionUsages`; `ReturnRequests` `1–n` `RefundRecords`.

### 5.2. 23 bảng dữ liệu (`AppDbContext.cs` & `ExtendedSchemaSync.cs`)

| Nhóm | Bảng (`DbSet`) | Vai trò & Trường mở rộng quan trọng |
|---|---|---|
| Tài khoản & RBAC | `Users`, `AdminRoles`, `UserExternalIdentities`, `UserAddresses`, `PasswordResetCodes` | Hồ sơ người dùng (`Role`, `TokenVersion`, `IsLocked`, `MembershipTier`, `TotalSpent12m`, `AdminRoleId`), vai trò Admin (`PermissionsJson`), định danh liên kết ngoài, sổ địa chỉ 3 cấp, mã quên mật khẩu |
| Sản phẩm & Tương tác | `Categories`, `Products`, `Evaluations`, `NewsletterSubscriptions` | Danh mục (`SortOrder`, `IconUrl`), sản phẩm (`Price`, `OriginalPrice`, `Stock`, `ReservedStock`, `ImagesJson`, `IsActive`, `IsDeleted`), đánh giá (`[BỔ SUNG TỪ CODE]` `UserId`, `OrderId`, `IsHidden`, `AdminReply`, `AdminRepliedAt`), email bản tin |
| Giỏ hàng & Khuyến mãi | `Carts`, `CartItems`, `Vouchers`, `PromotionUsages` | Giỏ server theo user, cấu hình voucher (`DiscountType`, `ScopeType`, `MinTier`, `OwnerUserId`, `Status`, `UsedCount`, `DisabledReason`), nhật ký lượt dùng theo đơn |
| Đơn hàng & Thanh toán | `Orders`, `OrderItems`, `OrderStatusHistories`, `PaymentTransactions`, `ReturnRequests`, `RefundRecords` | Đơn (`Status`, `StockDeducted`, `ExpiresAt`, `DeliveredAt`, `CompletedAt`, `Carrier`, `TrackingCode`, `InternalNote`), dòng sản phẩm, timeline (`PreviousStatus`), giao dịch PayOS/COD, yêu cầu trả hàng & bản ghi hoàn tiền |
| Hội viên & Hệ thống | `MembershipTierConfigs`, `PointTransactions`, `Notifications`, `AuditLogs` | Cấu hình 4 hạng (`MinSpent`, `SpendPerPoint`, `MaxPointsPercent`, `FreeShipThreshold`), sổ cái lô điểm (`RemainingPoints`, `ExpiresAt`), thông báo, nhật ký quản trị (`OldValueJson`, `NewValueJson`, `IpAddress`) |

### 5.3. Danh mục API đầy đủ (`Program.cs`)

| Nhóm | Endpoint tiêu biểu | Use case |
|---|---|---|
| Hệ thống & Y tế | `GET /health`, SignalR `/hubs/notifications` | Giám sát, real-time |
| Xác thực & Hồ sơ | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET/PUT /api/auth/profile`, `POST /api/auth/change-password`, `POST /api/auth/set-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/social/config`, `POST /api/auth/social/{google\|facebook\|mock}` | UC-KH-01 → 04 |
| Địa chỉ & Bản tin | `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}`, `PUT /api/addresses/{id}/default`, `POST /api/newsletter/subscribe` | UC-KH-04, 05 |
| Sản phẩm & Danh mục | `GET /api/categories`, `GET /api/products`, `GET /api/products/{id}`, `POST /api/products/{id}/evaluations` | UC-KH-05, 06 |
| Giỏ hàng | `GET /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/{id}`, `POST /api/cart/merge` | UC-KH-07 |
| Khuyến mãi (Khách) | `GET /api/vouchers`, `POST /api/vouchers/apply`, `POST /api/promotions/validate`, `GET /api/promotions/mine` | UC-KH-08 |
| Đơn hàng & Thanh toán | `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/history`, `GET /api/orders/{id}`, `POST /api/orders/{id}/cancel`, `POST /api/orders/{id}/confirm-received`, `POST /api/orders/{id}/returns`, `GET /api/orders/{id}/returns`, `GET /api/orders/{id}/invoice`, `GET /api/payments/status/{orderCode}`, `POST /api/payments/payos-webhook` | UC-KH-09 → 13 |
| Hội viên & Thông báo | `GET /api/membership/me`, `GET /api/membership/points`, `GET /api/membership/vouchers`, `PUT /api/membership/preferences`, `POST /api/membership/birthday-voucher`, `POST /api/membership/reorder/{orderId}`, `GET /api/notifications`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`, `POST /api/notifications/test` | UC-KH-14 |
| Quản trị Admin | `GET/PUT /api/admin/profile`, `POST /api/admin/change-password`, `GET /api/admin/dashboard`, `GET /api/admin/reports/revenue`, `POST /api/admin/upload`, `/api/admin/products` (`GET/POST/PUT/DELETE`), `/api/admin/categories` (`GET/POST/PUT/DELETE`), `/api/admin/orders` (`GET`, `GET /{id}`, `POST /status`, `/cancel`), `/api/admin/customers` (`GET`, `GET /{id}`, `POST /lock`, `/unlock`), `/api/admin/promotions` (`GET/POST/PUT/DELETE`, `POST /activate`, `/disable`, `GET /usage`), `/api/admin/membership` (`GET/PUT /config`, `POST /{userId}/adjust-points`), `/api/admin/evaluations` (`GET`, `POST /reply`, `POST /visibility`, `DELETE`), `/api/admin/returns` (`GET`, `POST /resolve`), `POST /api/admin/refunds/{id}/record`, `/api/admin/roles` (`GET/POST/PUT/DELETE`, `GET /{id}`), `/api/admin/admin-users` (`GET/POST/PUT`), `GET /api/admin/permissions`, `PUT /api/admin/accounts/{id}/role`, `GET /api/admin/audit-log` | UC-AD-01 → 14 |

### 5.4. Quy tắc nghiệp vụ xuyên suốt

| Mã | Quy tắc | Nguồn xử lý trong code |
|---|---|---|
| BR-01 | Mật khẩu tối thiểu 8 ký tự, có ít nhất 1 chữ hoa, `[BỔ SUNG TỪ CODE]` 1 chữ thường, 1 chữ số, 1 ký tự đặc biệt | `PasswordPolicy.Validate` |
| BR-02 | `[BỔ SUNG TỪ CODE]` Không bao giờ lưu mật khẩu dạng rõ; luôn băm bằng BCrypt | `AuthCommands.cs` |
| BR-03 | `[BỔ SUNG TỪ CODE]` Giỏ hàng không chốt giá; mọi đơn hàng tính tiền theo `Products.Price` hiện hành lúc checkout | `CartFeatures.cs`, `CheckoutCommandHandler` |
| BR-04 | Tồn kho khả dụng = `Stock - ReservedStock`; COD trừ `Stock` ngay, PayOS giữ chỗ `ReservedStock` tối đa 15 phút | `CheckoutCommandHandler`, `ReservationCleanupWorker` |
| BR-05 | Một đơn chỉ áp tối đa 1 voucher tiền hàng và 1 voucher freeship; tiền giảm không vượt `EligibleSubTotal` | `PromotionValidation.ValidateAsync` |
| BR-06 | Lượt voucher chỉ bị trừ khi đặt hàng thành công, và được hoàn lại khi hủy, trả hàng toàn bộ hoặc hết hạn 15 phút | `CheckoutCommandHandler`, `ReleaseOrderBenefitsAsync` |
| BR-07 | Phí ship chuẩn `25.000đ`; miễn phí theo ngưỡng `SubTotal >= 299.000đ`, theo hạng hội viên hoặc mã `FreeShip` | `CheckoutCommandHandler` |
| BR-08 | `1 điểm = 1.000đ`; trần dùng điểm theo hạng `10%` / `15%` / `20%` / `30%`; điểm hạn 12 tháng, trừ theo FIFO | `MembershipService` |
| BR-09 | Điểm và nâng hạng hội viên chỉ được ghi nhận khi đơn `Completed`: tích `Floor(tiền hàng sau giảm / SpendPerPoint)`, tự động tính `TotalSpent12m` (trừ hoàn trả) và nâng hạng tức thì | `OrderCompletion.ApplyCompletionAsync`, `MembershipService.SyncUserTierAsync` |
| BR-10 | Chuyển trạng thái đơn chỉ theo `OrderStateMachine.Allowed`; vào `Shipping` bắt buộc `Carrier` và `TrackingCode` 6–30 ký tự; `[BỔ SUNG TỪ CODE]` Admin bị cấm chuyển đơn sang `ReturnRequested` | `AdminGuard.cs`, `AdminOrderFeatures.cs`, `OrderDetailPage.tsx` |
| BR-11 | `[BỔ SUNG TỪ CODE]` Khuyến mãi `Active` chỉ được tăng `MaxUses` hoặc kéo dài `ExpiryDate`; **cho phép xóa cứng bất kể trạng thái khi chưa phát sinh đơn hàng áp dụng**, ngược lại phải dùng *Tắt khẩn cấp* | `AdminPromotionFeatures.cs`, `AdminPage.tsx` |
| BR-12 | Khóa tài khoản, đổi/đặt lại mật khẩu, đổi vai trò hoặc sửa ma trận quyền đều tăng `TokenVersion++` để thu hồi phiên ngay | `AdminGuard`, `AuthCommands`, `AdminFeatures`, `AdminRbacFeatures` |
| BR-13 | Mọi thao tác Admin nhạy cảm gọi `WriteAuditAsync` lưu `AuditLogs` (giá trị cũ, mới, IP) | `AdminGuard.WriteAuditAsync`, `Program.cs` |
| BR-14 | `[BỔ SUNG TỪ CODE]` Chỉ `Customer` sở hữu đơn hàng ở `Delivered`/`Completed` trong vòng 7 ngày mới được gửi yêu cầu trả hàng; Admin chỉ được Xem, Duyệt/Từ chối và Ghi nhận hoàn tiền | `OrderActions.cs`, `AdminOrderFeatures.cs` |
| BR-15 | `[BỔ SUNG TỪ CODE]` Chỉ `Customer` đã đăng nhập và có đơn hàng chứa sản phẩm ở trạng thái `Delivered`/`Completed` mới được đánh giá (1 lần / sản phẩm / đơn hàng qua `OrderId`); Admin chỉ Xem, Phản hồi, Ẩn/Hiện và Xóa đánh giá | `ProductDetailAndEvaluations.cs`, `AdminEvaluationFeatures.cs` |

---

## 6. Yêu cầu phi chức năng

1. **Bảo mật và toàn vẹn phiên:** Mật khẩu băm BCrypt; JWT ký HMAC-SHA256 hạn 1 giờ; `TokenVersion` kiểm tra ở tầng Auth và `AdminGuard` để thu hồi quyền ngay; webhook PayOS xác minh chữ ký HMAC-SHA256 trước khi trừ kho; trang Admin tách cổng `3001`, không đi qua Gateway.
2. **Toàn vẹn dữ liệu và đồng thời (ACID):** `CheckoutCommandHandler`, `CancelOrderCommandHandler`, `ChangeOrderStatusCommandHandler`, `PayOSWebhookCommandHandler`, `ResolveReturnRequestCommandHandler` đều bọc trong `BeginTransactionAsync` kèm `CreateExecutionStrategy()`; lỗi giữa chừng thì rollback toàn bộ.
3. **Chống trùng lặp (Idempotency):** `IdempotencyKey` khi checkout; `ReleaseOrderBenefitsAsync` (không hoàn điểm hay nhả voucher hai lần); `ApplyCompletionAsync` (không cộng điểm hai lần); webhook PayOS lặp cho đơn đã `Paid` không trừ kho lần hai.
4. **Hiệu năng:** `ResilientCacheService` hỗ trợ đệm danh mục và sản phẩm; Website khách hàng phân trang 12 sản phẩm/trang; Admin phân trang 10–20 dòng/trang; `ReservationCleanupWorker` quét mỗi 60 giây.
5. **Khả dụng và chịu lỗi:** Kafka không khả dụng không làm thất bại đăng nhập hay đặt hàng; thông báo lưu ở bảng `Notifications` nên không mất khi mất kết nối SignalR.
6. **Khả năng bảo trì:** Kiến trúc Vertical Slice (`Command`/`Query` + `Validator` + `Handler` trong `Features/`), triển khai 6 container bằng Docker Compose kèm `ExtendedSchemaSync` và `DbInitializer` an toàn dữ liệu.
7. **Kiểm thử tự động:** `[BỔ SUNG TỪ CODE]` Bộ test Vitest đang chạy xanh: **202/202 test cases** trên 9 file test cho Admin (`src/Admin`) và **136/136 test cases** trên 14 file test cho Website khách (`src/Frontend` qua `npm run test:web`), kèm kiểm tra `tsc --noEmit` và `vite build` cho cả hai ứng dụng.

---

## 7. `[BỔ SUNG TỪ CODE]` Tổng hợp các điểm `[CẦN SỬA CODE]` cần theo dõi

| STT | Phạm vi | File / Vị trí chính xác | Vấn đề hiện tại trong code | Mức độ |
|---|---|---|---|---|
| 1 | Khách hàng (Admin Edit) | `src/Admin/src/components/admin/AdminPage.tsx` (`saveCustomer`, dòng 2154) vs `src/Backend/Program.cs` | UI Admin có màn chỉnh sửa gọi `PUT /api/admin/customers/{id}`, nhưng Backend chưa có endpoint này (lỗi `405` khi bấm Lưu). | **Cao** |
| 2 | Đồng bộ Realtime Admin → Web | `src/Backend/Features/Admin/AdminOrderFeatures.cs`, `src/Backend/Features/Orders/OrderActions.cs`, `OrderCompletion.cs` | Khi Admin đổi trạng thái/hủy đơn, duyệt trả/hoàn tiền hoặc khách lên hạng, Backend chưa tạo `Notifications` đầy đủ và chưa đẩy SignalR `ReceiveOrderStatusUpdate` / `ReceiveNotification` tới khách (Web khách chỉ thấy khi reload). | Trung bình |
| 3 | Hoàn tiền khi hủy đơn `Paid` | `src/Backend/Features/Orders/CancelOrder/CancelOrderCommand.cs`, `AdminOrderFeatures.cs:255` | Hủy đơn PayOS đã `Paid` (khách tự hủy hoặc Admin hủy) hoàn kho/điểm/voucher nhưng chưa tự tạo bản ghi `RefundRecords` (`PendingRefund`) để ghi nhận mã hoàn tiền. | Trung bình |
| 4 | Bảo mật API `customers` cho Dashboard | `src/Backend/Program.cs:1475` (`GET /api/admin/customers`) | Endpoint đang cho phép cả quyền `dashboard:view` gọi lấy danh sách khách để `Dashboard.tsx` tự tính thống kê thay vì trả số liệu gộp từ `GET /api/admin/dashboard`. | Trung bình |
| 5 | Tiền hoàn trả hàng & minh chứng ảnh | `src/Backend/Features/Orders/OrderActions.cs:224`, `Program.cs:2005` | `refundAmount` tính theo `item.UnitPrice * Quantity` (chưa trừ theo tỉ lệ voucher/điểm đã áp trên đơn); API tạo trả hàng chưa nhận file ảnh minh chứng và chưa tạo thông báo cho Admin. | Trung bình |
| 6 | SignalR khi đánh giá sản phẩm | `src/Backend/Features/Products/ProductDetailAndEvaluations.cs:233` | `AddEvaluationCommandHandler` gọi `Clients.All.ReceiveNotification(notif)` phát toast sang toàn bộ phiên đang mở thay vì chỉ thông báo Admin/lưu `Notifications`. | Thấp |
| 7 | Sửa khuyến mãi `Disabled` & cột Usage | `src/Backend/Features/Admin/AdminPromotionFeatures.cs:215, 263` | `UpdatePromotionCommandHandler` áp dụng hạn chế kiểu `Active` cho cả mã `Disabled`; `ListPromotionUsageQueryHandler` chưa trả `OrderTotalAmount`, `OrderStatus`. | Thấp |
| 8 | Thông báo lưu cấu hình hội viên | `src/Backend/Features/Admin/AdminPromotionFeatures.cs:372`, `AdminPage.tsx:3838` | Chuỗi thông báo vẫn ghi *"áp dụng cho đơn phát sinh sau"* dù code đã đồng bộ lại hạng khách hàng ngay lập tức (`SyncUserTierAsync`). | Thấp |
| 9 | Máy trạng thái `AdminGuard` | `src/Backend/Features/Admin/AdminGuard.cs:146` | `OrderStateMachine.Allowed[Delivered]` vẫn chứa `ReturnRequested` (hiện được chặn bổ sung trong `ChangeOrderStatusCommandHandler`). | Thấp |
| 10 | Rollback AuditLog & Cache Redis | `src/Backend/Features/Admin/AdminGuard.cs:117`, `AdminFeatures.cs` | `WriteAuditAsync` nuốt ngoại lệ ngoài transaction nên lỗi audit không rollback nghiệp vụ; các thao tác sửa/xóa SP/danh mục chưa xóa cache nếu sau này bật Redis. | Thấp |
