# Tài liệu Đặc tả Yêu cầu Phần mềm (SRS) — Hệ thống Website Bán Hàng Mỹ Phẩm DAFL

**Phiên bản:** 2.0 (Cập nhật đồng bộ mã nguồn thực tế — cả Website Khách hàng & Trang quản trị Admin)  
**Tên hệ thống:** DAFL Store — Website Thương mại Điện tử Mỹ phẩm & Hệ thống Quản trị  
**Ngăn xếp công nghệ:** React 18 + TypeScript + Vite | .NET 8 (Vertical Slice Architecture + MediatR + FluentValidation + EF Core) | YARP Gateway | PostgreSQL 16 | Apache Kafka 3.7 | SignalR | Docker Compose

---

## Mục lục

1. [Chương 1 — Giới thiệu tổng quan](#chương-1--giới-thiệu-tổng-quan)
2. [Chương 2 — Mô tả tổng thể hệ thống](#chương-2--mô-tả-tổng-thể-hệ-thống)
3. [Chương 3 — Yêu cầu chức năng Website Khách hàng](#chương-3--yêu-cầu-chức-năng-website-khách-hàng)
4. [Chương 4 — Yêu cầu chức năng Trang quản trị Admin](#chương-4--yêu-cầu-chức-năng-trang-quản-trị-admin)
5. [Chương 5 — Mô hình dữ liệu & Danh mục API](#chương-5--mô-hình-dữ-liệu--danh-mục-api)
6. [Chương 6 — Yêu cầu phi chức năng](#chương-6--yêu-cầu-phi-chức-năng)

---

## Chương 1 — Giới thiệu tổng quan

### 1.1. Mục đích tài liệu
Tài liệu Đặc tả Yêu cầu Phần mềm (Software Requirements Specification — SRS) mô tả đầy đủ các yêu cầu chức năng, luồng nghiệp vụ liên kết giữa **Website Khách hàng** và **Trang quản trị Admin**, mô hình cơ sở dữ liệu PostgreSQL, danh mục API và các yêu cầu phi chức năng của hệ thống **DAFL Store**, được đối chiếu trực tiếp từ mã nguồn thực tế đang chạy trong hệ thống.

### 1.2. Phạm vi hệ thống
Hệ thống DAFL Store gồm 6 dịch vụ chạy đồng bộ qua `docker-compose.yml`:

| Thành phần | Container | Cổng | Công nghệ chính | Trách nhiệm |
|---|---|---|---|---|
| Website Khách hàng | `dafl-frontend` | `3000` | React 18, Vite, React Router, SignalR Client | Mua sắm mỹ phẩm, giỏ hàng, thanh toán, theo dõi đơn, hội viên |
| Trang quản trị Admin | `dafl-admin` | `3001` | React 18, Vite, Recharts, Lucide | Dashboard doanh thu, đơn hàng, trả hàng, sản phẩm, khuyến mãi, RBAC |
| Backend API | `dafl-backend` | `5000` (ngoài) / `8080` (Docker) | .NET 8, MediatR, FluentValidation, EF Core 8 | Toàn bộ logic nghiệp vụ, JWT, PayOS, RBAC, upload ảnh, worker nền |
| API Gateway | `dafl-gateway` | `8080` | YARP (.NET 8) | Điều phối route `/api`, `/uploads`, `/health`, `/` cho Website Khách hàng |
| Cơ sở dữ liệu | `dafl-postgres` | `5432` | PostgreSQL 16 Alpine | Lưu trữ 23 bảng dữ liệu nghiệp vụ (`dafl_db`) |
| Message Broker | `dafl-kafka` | `9092` | Apache Kafka 3.7 (KRaft) | Phát & tiêu thụ sự kiện `payment-events`, `notification-events` |

### 1.3. Thuật ngữ & Khái niệm nghiệp vụ
- **JWT (`TokenVersion`):** Token xác thực thời hạn 1 giờ, chứa `Claim` định danh và phiên bản token (`TokenVersion`). Khi tài khoản bị khóa, đổi mật khẩu hoặc đổi vai trò, hệ thống tăng `TokenVersion++` để vô hiệu hóa ngay mọi JWT cũ.
- **Tồn kho khả dụng (`AvailableStock`):** Được tính theo công thức `Stock - ReservedStock`. Đơn **COD** trừ trực tiếp `Stock` khi đặt hàng; đơn **PayOS** giữ chỗ vào `ReservedStock` trong **15 phút** và chỉ chuyển sang trừ `Stock` thật khi thanh toán thành công.
- **RBAC Quản trị (`AdminRoles`):** Cơ chế phân quyền chi tiết cho khu vực Admin, tách biệt hoàn toàn với tài khoản Khách hàng (`Customer`).
- **FIFO điểm hội viên:** Điểm thưởng có hạn **12 tháng** kể từ lúc tích/hoàn; khi tiêu điểm (`1 điểm = 1.000₫`), hệ thống trừ ưu tiên các lô điểm **sắp hết hạn trước**.
- **`Idempotency-Key`:** Khóa chống trùng lặp gửi kèm ở bước thanh toán giúp đảm bảo bấm đặt hàng nhiều lần chỉ sinh đúng 1 đơn hàng duy nhất.

---

## Chương 2 — Mô tả tổng thể hệ thống

### 2.1. Kiến trúc triển khai & kết nối

```mermaid
flowchart LR
    U1["Khách hàng (:3000)"] --> FE["dafl-frontend (Nginx + React)"]
    U2["Quản trị viên (:3001)"] --> AD["dafl-admin (Nginx + React)"]
    FE --> GW["dafl-gateway (YARP :8080)"]
    GW --> BE["dafl-backend (.NET 8 :5000/:8080)"]
    AD -->|"/api/admin/*"| BE
    BE --> PG["dafl-postgres (PostgreSQL :5432)"]
    BE --> KF["dafl-kafka (Kafka KRaft :9092)"]
    BE <-->|"SignalR /hubs/notifications"| FE
    BE <-->|"PayOS + Webhook"| PAY["Cổng thanh toán PayOS"]
```

> **Quy tắc tách kênh truy cập:** Trang Admin (`:3001`) chạy hoàn toàn độc lập với Website Khách hàng (`:3000`) và **không đi qua API Gateway**. Mọi route `/api/admin/*` đều bị chặn bởi `AdminGuard.RequireSuperAdminAsync` đối với tài khoản `Customer` (`HTTP 403`).

### 2.2. Các tác nhân hệ thống (Actors)

| Tác nhân | Vai trò DB (`Users.Role`) | Phạm vi truy cập |
|---|---|---|
| **Khách vãng lai (Guest)** | Chưa đăng nhập | Xem trang chủ, danh mục, sản phẩm, đánh giá; thao tác giỏ hàng lưu trên `localStorage`; áp thử voucher cơ bản. Bị yêu cầu đăng nhập khi thanh toán. |
| **Khách hàng (Customer)** | `Customer` (`AdminRoleId = NULL`) | Toàn bộ chức năng mua sắm, gộp giỏ (`merge`), đặt hàng COD/PayOS, áp voucher + điểm, theo dõi/hủy đơn, yêu cầu trả hàng, quản lý địa chỉ, hội viên, đánh giá, thông báo. Bị chặn truy cập Admin (`HTTP 403`). |
| **Nhân viên quản trị (AdminStaff)** | `AdminStaff` (`AdminRoleId` gán từ `AdminRoles`) | Truy cập khu vực Admin (`:3001`) theo vai trò được gán trong bảng `AdminRoles` (`PermissionsJson`). Không vào được Website khách hàng dưới tư cách quản trị viên. |
| **Quản trị viên hệ thống (SuperAdmin)** | `SuperAdmin` (`AdminRoleId = ROLE_SUPERADMIN`) | Toàn quyền vận hành khu vực Admin, tạo/sửa/xóa vai trò, quản lý tài khoản quản trị, xử lý toàn bộ nghiệp vụ bán hàng và xem nhật ký hệ thống. |

---

## Chương 3 — Yêu cầu chức năng Website Khách hàng

Địa chỉ truy cập: `http://localhost:3000` (mã nguồn chính trong `src/Frontend/` và `src/Shared/`).

### 3.1. UC-KH-01: Tài khoản, Xác thực & Hồ sơ cá nhân
- **Đăng ký tài khoản (`POST /api/auth/register`):**
  - Kiểm tra định dạng email hợp lệ, không trùng email (không phân biệt hoa thường).
  - Kiểm tra chính sách mật khẩu (`PasswordPolicy.Validate`): tối thiểu **8 ký tự**, có ít nhất **1 chữ hoa (`A-Z`)**, **1 chữ số (`0-9`)**, **1 ký tự đặc biệt**.
  - Mã hóa mật khẩu bằng BCrypt và cấp JWT kèm thông tin `UserDto`.
- **Đăng nhập (`POST /api/auth/login`):**
  - Hỗ trợ đăng nhập bằng email (hoặc bí danh `admin` khi cấu hình phù hợp). Kiểm tra `IsLocked`; nếu tài khoản bị khóa trả lỗi từ chối đăng nhập.
  - Cập nhật `LastLoginAt`, phát sự kiện `USER_LOGIN` qua Kafka/SignalR.
  - Ngay sau khi đăng nhập thành công trên Website Khách hàng, hệ thống tự động gọi `POST /api/cart/merge` để gộp giỏ hàng tạm trong `localStorage` vào giỏ hàng server.
- **Quên mật khẩu & Đặt lại mật khẩu (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`):**
  - Sinh mã khôi phục có thời hạn lưu tại bảng `PasswordResetCodes`, gửi email qua `SmtpEmailSender`.
  - Xác thực mã hợp lệ, đặt mật khẩu mới theo `PasswordPolicy` và tăng `TokenVersion++`.
- **Quản lý hồ sơ & Đổi mật khẩu (`GET/PUT /api/auth/profile`, `POST /api/auth/change-password`, `POST /api/auth/set-password`):**
  - Cập nhật `FullName`, `PhoneNumber` (định dạng Việt Nam `0\d{9}`), `Address`.
  - Đổi mật khẩu yêu cầu khớp mật khẩu cũ và thỏa `PasswordPolicy`.
- **Sổ địa chỉ giao hàng (`GET/POST/PUT/DELETE /api/addresses`, `PUT /api/addresses/{id}/default`):**
  - Chọn địa giới hành chính Việt Nam 3 cấp (`Tỉnh/Thành`, `Quận/Huyện`, `Phường/Xã` từ `vietnamProvinces.ts`), đặt địa chỉ mặc định (`IsDefault`).

### 3.2. UC-KH-02: Trang chủ, Danh sách sản phẩm & Chi tiết sản phẩm
- **Trang chủ (`/`) & Trang giới thiệu (`/about`):**
  - Banner thương hiệu DAFL, các khối sản phẩm nổi bật/bán chạy/mới, dải danh mục mỹ phẩm, banner giới thiệu và form đăng ký nhận bản tin tại Footer (`POST /api/newsletter/subscribe`).
- **Danh mục & Lọc tìm kiếm sản phẩm (`GET /api/categories`, `GET /api/products`):**
  - Hiển thị **10 danh mục mỹ phẩm** ở dạng thanh tab chữ tối giản 1 hàng gạch chân (`CategoryFilter.tsx`), kết hợp bộ lọc cột bên trái (`KHOẢNG GIÁ` gồm các mức cố định: `Dưới 100.000đ`, `100.000đ – 300.000đ`, `300.000đ – 500.000đ`, `500.000đ – 1.000.000đ`, `Trên 1.000.000đ`, hoặc nhập tay `Từ (₫)` – `Đến (₫)`).
  - Hỗ trợ tìm kiếm theo từ khóa, lọc trạng thái còn hàng/hết hàng, sắp xếp (`Mới nhất`, `Giá tăng dần`, `Giá giảm dần`) và phân trang **12 sản phẩm/trang**.
- **Chi tiết sản phẩm & Đánh giá (`GET /api/products/{id}`, `POST /api/products/{id}/evaluations`):**
  - Thư viện ảnh lớn + danh sách ảnh phụ (`ProductGallery.tsx`), hiển thị giá bán, giá gốc (nếu có giảm giá), số lượng tồn kho khả dụng (`Stock - ReservedStock`), bộ chọn số lượng, nút `Thêm vào giỏ` / `Mua ngay`.
  - Hiển thị danh sách đánh giá theo số sao (`Evaluations`) và cho phép khách hàng gửi đánh giá mới (`ReviewForm.tsx`).

### 3.3. UC-KH-03: Giỏ hàng (`CartDrawer.tsx` & `/cart`)
- **Chế độ Guest (chưa đăng nhập):** Lưu giỏ hàng trên `localStorage` (`dafl_guest_cart`). Khi vào trang chủ/sản phẩm, Frontend đồng bộ lại giá và tồn kho từ server (`syncGuestCartFromServer`).
- **Chế độ Đã đăng nhập:** Toàn bộ thao tác thêm (`POST /api/cart/items`), sửa số lượng (`PUT /api/cart/items/{id}`), xóa (`DELETE /api/cart/items/{id}`), gộp giỏ (`POST /api/cart/merge`) lưu trực tiếp vào bảng `Carts` & `CartItems`.
- **Ràng buộc nghiệp vụ:** Không cho phép thêm sản phẩm `IsActive = false` hoặc số lượng vượt quá tồn kho khả dụng (`Stock - ReservedStock`). Nếu giá sản phẩm thay đổi từ lần thêm trước, hệ thống thông báo cờ thay đổi giá trên giỏ hàng.

### 3.4. UC-KH-04: Khuyến mãi & Sử dụng điểm hội viên khi thanh toán
- **Hiển thị voucher khả dụng (`GET /api/vouchers`, `GET /api/promotions/mine`):**
  - Trả về voucher còn hiệu lực; riêng `/api/promotions/mine` trả thêm voucher cá nhân (`OwnerUserId`) và kiểm tra điều kiện theo tài khoản.
- **Kiểm tra & áp dụng mã (`POST /api/vouchers/apply`, `POST /api/promotions/validate`):**
  - Sử dụng bộ quy tắc chuẩn 9 bước trong `PromotionValidation.ValidateAsync`:
    1. Mã tồn tại, `IsActive = true`, `Status == "Active"`, và khớp `OwnerUserId` nếu là voucher cá nhân.
    2. Trong khung thời gian `StartDate <= now < ExpiryDate`.
    3. Tổng lượt `UsedCount < MaxUses`.
    4. Chưa vượt `MaxUsesPerUser` của người dùng (kiểm tra trong `PromotionUsages`).
    5. Tổng tiền hàng (`SubTotal`) đạt `MinOrderAmount`.
    6. Đúng phạm vi áp dụng (`All` / `Category` / `Product`); số tiền giảm chỉ tính trên `EligibleSubTotal` của các sản phẩm thuộc phạm vi.
    7. Đạt hạng hội viên tối thiểu `MinTier` (`Member < Silver < Gold < Diamond`).
    8. Không xung đột cộng dồn (**tối đa 1 voucher tiền hàng + 1 voucher freeship**).
    9. Tính số tiền giảm và kẹp trần: `Percentage` kẹp theo `MaxDiscountAmount`; `FreeShip` kẹp theo phí vận chuyển thực tế; không bao giờ giảm vượt quá `EligibleSubTotal`.
- **Phí vận chuyển & Quy đổi điểm hội viên (`CheckoutCommandHandler`):**
  - Phí ship chuẩn là **25.000₫**; miễn phí vận chuyển mặc định khi `SubTotal >= 299.000₫`, hoặc theo ngưỡng ưu đãi của hạng hội viên (`Bạc >= 199.000₫`, `Vàng >= 99.000₫`, `Kim cương`: mọi đơn), hoặc khi áp dụng mã `FreeShip`.
  - Điểm hội viên quy đổi **1 điểm = 1.000₫**, giới hạn tỷ lệ trừ tối đa trên tiền hàng sau voucher theo hạng (`Thường: 10%`, `Bạc: 15%`, `Vàng: 20%`, `Kim cương: 30%`).

### 3.5. UC-KH-05: Đặt hàng & Thanh toán (`POST /api/orders/checkout`)
- Yêu cầu khách hàng đã đăng nhập và có ít nhất 1 sản phẩm hợp lệ trong giỏ, cùng thông tin nhận hàng đầy đủ.
- Kiểm tra `IdempotencyKey`: nếu đã tồn tại đơn có cùng `IdempotencyKey`, trả về ngay đơn cũ, không tạo trùng.
- Thực thi toàn bộ trong **Database Transaction**:
  - Sinh mã hiển thị dạng `DH{yyyyMMdd}-{seq}` (VD: `DH20261214-0001`).
  - **Luồng COD:** Trừ `Product.Stock` ngay, đặt `StockDeducted = true`, tạo đơn ở trạng thái `Pending` (*Chờ xác nhận*).
  - **Luồng PayOS:** Tăng `Product.ReservedStock` để giữ chỗ trong **15 phút** (`ExpiresAt = now + 15m`), `StockDeducted = false`, gọi `PayOSService` sinh link thanh toán QR (`PayOSCheckoutUrl`).
  - Tăng `Voucher.UsedCount++` và ghi bản ghi vào `PromotionUsages`; trừ điểm theo lô FIFO nếu có dùng điểm; xóa giỏ hàng sau khi đặt thành công.
- **Webhook PayOS (`POST /api/payments/payos-webhook`):**
  - Xác thực chữ ký `HMAC-SHA256`, xử lý idempotent nếu đơn đã `Paid`.
  - Chuyển đơn sang `Paid`, trừ `Stock` thật và giảm `ReservedStock`, đặt `StockDeducted = true`, ghi `PaymentTransaction`.
- **Worker dọn đơn hết hạn (`ReservationCleanupWorker`):**
  - Chạy định kỳ mỗi **60 giây**, tìm các đơn `Pending + PaymentMethod == "PayOS"` đã quá 15 phút (`ExpiresAt <= now`), chuyển sang `Expired`, nhả `ReservedStock`, hoàn điểm và nhả lượt voucher.

### 3.6. UC-KH-06: Lịch sử đơn hàng, Hủy đơn, Hoàn tất & Trả hàng
- **Danh sách & Chi tiết đơn hàng (`GET /api/orders`, `GET /api/orders/history`, `GET /api/orders/{id}`, `GET /api/orders/{id}/invoice`):**
  - Lọc theo trạng thái, tìm kiếm theo mã đơn, phân trang, xem timeline lịch sử `OrderStatusHistories` và hóa đơn chi tiết.
- **Khách hàng hủy đơn (`POST /api/orders/{id}/cancel`):**
  - Chỉ cho phép hủy khi đơn ở trạng thái `Pending (với COD)` hoặc `Paid`, `Confirmed`, `Preparing`.
  - Đơn `Pending + PayOS` chưa thanh toán không hủy tay mà tự chuyển `Expired` sau 15 phút giữ chỗ.
  - Hoàn trả tồn kho (`Stock` nếu `StockDeducted == true`, ngược lại nhả `ReservedStock`) và gọi `MembershipService.ReleaseOrderBenefitsAsync` để hoàn điểm + nhả lượt voucher.
- **Xác nhận đã nhận hàng (`POST /api/orders/{id}/confirm-received`):**
  - Chuyển từ `Delivered` sang `Completed` thông qua `OrderCompletion.ApplyCompletionAsync`: cộng điểm thưởng (`Floor((SubTotal - DiscountAmount - PointsDiscount) / SpendPerPoint)`), tính lại `TotalSpent12m`, kiểm tra nâng hạng ngay và tặng **voucher chào mừng 10% (tối đa 100.000₫, hạn 14 ngày)** nếu thăng hạng.
- **Yêu cầu trả hàng (`POST /api/orders/{id}/returns`, `GET /api/orders/{id}/returns`):**
  - Tạo yêu cầu trả hàng từ đơn đã `Delivered` kèm lý do và minh chứng.
- **Mua lại (`POST /api/membership/reorder/{orderId}`):** Đưa các sản phẩm còn bán từ đơn cũ trở lại giỏ hàng.

### 3.7. UC-KH-07: Hội viên, Thông báo Real-time & Bản tin
- **Hội viên (`MembershipPage.tsx`, `/api/membership/*`):** Xem hạng hiện tại, tổng chi tiêu 12 tháng, số dư điểm khả dụng, điểm sắp hết hạn trong 30 ngày, lịch sử điểm (`PointTransactions`), đổi voucher sinh nhật (`POST /api/membership/birthday-voucher`).
- **Thông báo (`GET /api/notifications`, `PUT /api/notifications/{id}/read`, `SignalR /hubs/notifications`):** Đọc, đánh dấu đã đọc và nhận thông báo tức thời từ Backend/Kafka.

---

## Chương 4 — Yêu cầu chức năng Trang quản trị Admin

Địa chỉ truy cập: `http://localhost:3001/admin` (mã nguồn chính trong `src/Admin/`).  
Menu điều hướng gồm **12 mục chia thành 5 nhóm**:
- `Tổng quan`
- **Bán hàng:** `Đơn hàng`, `Trả hàng`, `Khuyến mãi`
- **Quản lý sản phẩm:** `Sản phẩm`, `Danh mục`, `Đánh giá`
- **Quản trị:** `Khách hàng`, `Hội viên`
- **Hệ thống:** `Quản trị viên`, `Vai trò & Phân quyền`, `Nhật ký hệ thống`

### 4.1. UC-AD-01: Đăng nhập & Tài khoản quản trị
- Đăng nhập dùng chung cơ chế JWT (`POST /api/auth/login`), sau đó `App.tsx` kiểm tra quyền thông qua `GET /api/admin/profile`. Nếu tài khoản có `Role == "Customer"`, giao diện từ chối quyền vào Admin.
- Hồ sơ quản trị (`AdminProfilePage.tsx`, `PUT /api/admin/profile`, `POST /api/admin/change-password`) cho phép cập nhật thông tin cá nhân và đổi mật khẩu.

### 4.2. UC-AD-02: Tổng quan (Dashboard) & Báo cáo doanh thu
- API: `GET /api/admin/dashboard` & `GET /api/admin/reports/revenue?from=...&to=...`.
- Thành phần giao diện (`Dashboard.tsx`):
  - Bộ chọn kỳ nhanh (`Hôm nay`, `7 ngày`, `30 ngày`, `Tháng này`, `Tùy chọn`) kết hợp thanh lọc `Từ ngày` – `Đến ngày` + nút `Áp dụng` luôn hiển thị ngay dưới tiêu đề `Tổng quan`.
  - 5 thẻ KPI chính: Doanh thu, Đơn hàng, Giá trị đơn trung bình, Khách hàng mới, Tỷ lệ hủy/trả hàng (kèm so sánh % với kỳ trước tương ứng).
  - Biểu đồ diện tích `Doanh thu / Số đơn` (Recharts `AreaChart`) so sánh kỳ này vs kỳ trước, kèm chế độ `Xem dạng bảng` hiển thị bảng doanh thu theo ngày/tuần/tháng với **phân trang 10 dòng/trang**.
  - Biểu đồ tròn `Đơn hàng theo trạng thái`, khối `Cần xử lý ngay` (đơn chờ xác nhận, trả hàng chờ duyệt, đánh giá mới, SP sắp hết/hết hàng, KM sắp hết hạn), `Top sản phẩm bán chạy`, `Phân bổ hạng hội viên`, và `Khuyến mãi đang chạy`.

### 4.3. UC-AD-03: Quản lý đơn hàng (`OrderStateMachine`)
- API: `GET /api/admin/orders`, `GET /api/admin/orders/{id}`, `POST /api/admin/orders/{id}/status`, `POST /api/admin/orders/{id}/cancel`.
- Xem chi tiết đơn (`OrderDetailPage.tsx`), sửa ghi chú nội bộ (`InternalNote`), chuyển trạng thái chỉ theo các bước hợp lệ trong máy trạng thái `OrderStateMachine.Allowed`:

```mermaid
stateDiagram-v2
    [*] --> Pending : Đặt hàng
    Pending --> Paid : PayOS Webhook thành công
    Pending --> Confirmed : Admin xác nhận (COD)
    Pending --> Expired : PayOS quá 15 phút
    Pending --> Cancelled : Hủy đơn (COD)
    Paid --> Confirmed : Admin xác nhận
    Paid --> Preparing : Admin chuẩn bị hàng
    Paid --> Cancelled : Hủy đơn
    Confirmed --> Preparing : Chuẩn bị hàng
    Confirmed --> Shipping : Xuất kho giao vận
    Confirmed --> Cancelled : Hủy đơn
    Preparing --> Shipping : Xuất kho giao vận
    Preparing --> Cancelled : Hủy đơn
    Shipping --> Delivered : Giao thành công
    Delivered --> Completed : Hoàn tất / Khách nhận hàng
    Delivered --> ReturnRequested : Khách yêu cầu trả hàng
    ReturnRequested --> Delivered : Từ chối trả hàng
    ReturnRequested --> Cancelled : Duyệt trả & hoàn tất
    Completed --> [*]
    Cancelled --> [*]
    Expired --> [*]
```

- **Quy tắc bắt buộc:** Khi chuyển sang `Shipping`, Admin **bắt buộc** nhập `Đơn vị vận chuyển` (`Carrier`) và `Mã vận đơn` (`TrackingCode`, 6–30 ký tự). Mọi thay đổi đều ghi vào `OrderStatusHistories` và `AuditLogs`.

### 4.4. UC-AD-04: Quản lý trả hàng & hoàn tiền
- API: `GET /api/admin/returns`, `POST /api/admin/returns/{id}/resolve`, `POST /api/admin/refunds/{id}/record`.
- Khi Admin duyệt yêu cầu trả hàng (`Approve = true`): hoàn tồn kho sản phẩm, tạo bản ghi hoàn tiền (`RefundRecords`), gọi `ReleaseOrderBenefitsAsync` để hoàn điểm đã dùng/nhả voucher, và gọi `RevokeEarnedPointsAsync` nếu đơn trước đó đã cộng điểm thưởng (`Completed`), đồng thời cập nhật lại chi tiêu 12 tháng.

### 4.5. UC-AD-05: Quản lý khuyến mãi (`PromoPages.tsx`, `AdminForms.tsx`)
- API: `GET/POST /api/admin/promotions`, `PUT/DELETE /api/admin/promotions/{id}`, `POST /api/admin/promotions/{id}/activate`, `POST /api/admin/promotions/{id}/disable`, `GET /api/admin/promotions/{id}/usage`.
- **Vòng đời chặt chẽ:**
  - Khuyến mãi tạo mới luôn ở trạng thái **`Nháp (Draft)`** (`IsActive = false`). Chỉ ở trạng thái `Draft` mới được sửa toàn bộ trường thông tin và mới được **Xóa** (với điều kiện `UsedCount == 0`).
  - Khi bấm **Kích hoạt (`Active`)**, khuyến mãi bắt đầu có hiệu lực. Ở trạng thái `Active`, hệ thống **chỉ cho phép tăng `MaxUses` hoặc kéo dài `ExpiryDate`** — cấm giảm lượt hoặc rút ngắn hạn dùng để tránh ảnh hưởng khách đang checkout.
  - Nút **Tắt khẩn cấp (`Disabled`)** yêu cầu nhập `Reason` (`DisabledReason`); các đơn đã áp thành công trước thời điểm tắt vẫn giữ nguyên số tiền giảm.
- **Lịch sử sử dụng (`/promotions/:code/usages`):** Hiển thị thông tin tổng quan mã và bảng 4 cột (`Mã đơn`, `Khách hàng`, `Số tiền giảm`, `Thời gian sử dụng`) kèm lọc tìm kiếm, lọc khoảng ngày và phân trang.

### 4.6. UC-AD-06: Quản lý Sản phẩm, Danh mục & Đánh giá
- **Sản phẩm (`ProductPages.tsx`, `AdminForms.tsx`):** Bố cục form thêm/sửa full-width 2 cột (`Thông tin cơ bản`, `Mô tả`, `Hình ảnh` upload nhiều ảnh qua `POST /api/admin/upload`, `Giá & tồn kho`, `Trạng thái`). Hỗ trợ ẩn/hiện nhanh (`IsActive`) và xóa mềm (giữ toàn vẹn lịch sử đơn cũ).
- **Danh mục (`EntityPages.tsx`, `AdminForms.tsx`):** CRUD danh mục mỹ phẩm kèm `SortOrder`, `IsActive`, `IconUrl` và đếm số sản phẩm thuộc danh mục. Chặn xóa danh mục đang còn sản phẩm hoạt động.
- **Đánh giá (`GET/DELETE /api/admin/evaluations`):** Xem danh sách đánh giá theo sản phẩm/số sao/từ khóa, xem chi tiết và xóa đánh giá vi phạm kèm `ConfirmDialog`.

### 4.7. UC-AD-07: Quản lý Khách hàng & Hội viên
- **Khách hàng (`/customers`, `GET /api/admin/customers`, `GET /api/admin/customers/{id}`, `POST /api/admin/customers/{id}/lock|unlock`):** Chỉ quản lý người mua (`Role == "Customer"`), tách biệt hoàn toàn khỏi phân quyền Admin. Cho phép khóa/mở khóa tài khoản kèm lý do (khi khóa tự động tăng `TokenVersion++`).
- **Hội viên (`/membership`, `GET/PUT /api/admin/membership/config`, `POST /api/admin/membership/{userId}/adjust-points`):** Cấu hình ngưỡng chi tiêu 12 tháng, tỷ lệ tích điểm (`SpendPerPoint`), % tối đa được dùng điểm, ngưỡng freeship của 4 hạng; cộng/trừ điểm thủ công có lý do và ghi nhật ký `AuditLogs`.

### 4.8. UC-AD-08: Quản trị viên & Vai trò phân quyền RBAC (`/admins`, `/roles`)
- **Quản trị viên (`AdminUsersSection`, `GET/POST/PUT /api/admin/admin-users`):** Quản lý riêng tài khoản quản trị (`SuperAdmin` / `AdminStaff`), tạo tài khoản quản trị mới, gán vai trò từ bảng `AdminRoles`, khóa/mở khóa tài khoản. Chặn tự khóa chính mình hoặc hạ cấp `SuperAdmin` cuối cùng.
- **Vai trò & Phân quyền (`RolesListSection`, `RoleFormPage`, `GET/POST/PUT/DELETE /api/admin/roles`, `GET /api/admin/roles/{id}`):**
  - Biểu mẫu toàn màn hình gồm `ID vai trò *` (VD: `ROLE_WAREHOUSE`), `Tên vai trò *`, `Đang hoạt động`, `Mô tả`, nút `Chọn tất cả` / `Bỏ chọn tất cả`.
  - Ma trận phân quyền gồm **5 cột hành động (`XEM | CHI TIẾT | THÊM MỚI | CHỈNH SỬA | XÓA`)** phủ **5 nhóm / 12 phân hệ Admin thực tế** (định nghĩa trong `AdminRbacCatalog`):
    1. *Quản trị hệ thống:* `Quản trị viên`, `Vai trò & Phân quyền`, `Nhật ký hoạt động`
    2. *Bán hàng:* `Đơn hàng`, `Trả hàng & Hoàn tiền`, `Khuyến mãi`
    3. *Quản lý sản phẩm:* `Sản phẩm`, `Danh mục`, `Đánh giá`
    4. *Quản trị khách hàng:* `Khách hàng`, `Hội viên`
    5. *Thống kê:* `Tổng quan & Doanh thu`
  - Không cho phép xóa hoặc khóa vai trò hệ thống `ROLE_SUPERADMIN`, và không cho xóa vai trò đang còn quản trị viên được gán.

### 4.9. UC-AD-09: Nhật ký hệ thống (`GET /api/admin/audit-log`)
- Ghi lại mọi thao tác quản trị quan trọng (`AuditLog`: `ActorUserId`, `ActorEmail`, `Action`, `EntityType`, `EntityId`, `Detail`, `BeforeJson`, `AfterJson`, `IpAddress`, `CreatedAt`), hỗ trợ lọc theo hành động, thời gian và phân trang.

---

## Chương 5 — Mô hình dữ liệu & Danh mục API

### 5.1. Sơ đồ quan hệ các thực thể cốt lõi

```mermaid
erDiagram
    AdminRoles ||--o{ Users : "gán cho quản trị viên"
    Users ||--o{ UserAddresses : "sở hữu"
    Users ||--o{ Notifications : "nhận"
    Users ||--o| Carts : "sở hữu"
    Users ||--o{ Orders : "đặt hàng"
    Users ||--o{ PointTransactions : "biến động điểm"
    Categories ||--o{ Products : "phân loại"
    Carts ||--o{ CartItems : "chứa"
    Products ||--o{ CartItems : "trong giỏ"
    Orders ||--o{ OrderItems : "gồm"
    Products ||--o{ OrderItems : "thuộc đơn"
    Orders ||--o{ OrderStatusHistories : "lịch sử trạng thái"
    Orders ||--o{ PaymentTransactions : "thanh toán"
    Orders ||--o{ PromotionUsages : "ghi nhận dùng mã"
    Vouchers ||--o{ PromotionUsages : "lượt dùng"
    Orders ||--o{ ReturnRequests : "yêu cầu trả"
    ReturnRequests ||--o| RefundRecords : "hoàn tiền"
    Products ||--o{ Evaluations : "được đánh giá"
```

### 5.2. Danh sách 23 bảng dữ liệu (`AppDbContext.cs`)

| Nhóm | Tên bảng | Mô tả vai trò |
|---|---|---|
| Tài khoản & RBAC | `Users`, `AdminRoles`, `UserExternalIdentities`, `UserAddresses`, `PasswordResetCodes` | Hồ sơ người dùng, vai trò phân quyền Admin (`PermissionsJson`), định danh liên kết, sổ địa chỉ, mã quên mật khẩu |
| Sản phẩm & Tương tác | `Categories`, `Products`, `Evaluations`, `NewsletterSubscriptions` | Danh mục mỹ phẩm, sản phẩm (`Stock`, `ReservedStock`), đánh giá sao, email bản tin |
| Giỏ hàng & Khuyến mãi | `Carts`, `CartItems`, `Vouchers`, `PromotionUsages` | Giỏ hàng server, cấu hình voucher (`DiscountType`, `ScopeType`, `MinTier`), nhật ký lượt sử dụng voucher theo đơn |
| Đơn hàng & Thanh toán | `Orders`, `OrderItems`, `OrderStatusHistories`, `PaymentTransactions`, `ReturnRequests`, `RefundRecords` | Đơn hàng (`Status`, `StockDeducted`, `ExpiresAt`), dòng sản phẩm, timeline, giao dịch PayOS/COD, yêu cầu trả & hoàn tiền |
| Hội viên & Hệ thống | `MembershipTierConfigs`, `PointTransactions`, `Notifications`, `AuditLogs` | Cấu hình 4 hạng hội viên, sổ cái lô điểm (`RemainingPoints`, `ExpiresAt`), thông báo real-time, nhật ký quản trị |

### 5.3. Tổng hợp các nhóm API chính (`Program.cs`)

| Nhóm API | Tiền tố / Endpoint tiêu biểu | Mục đích |
|---|---|---|
| Xác thực & Hồ sơ | `/api/auth/register`, `login`, `me`, `profile`, `change-password`, `forgot-password`, `reset-password` | Đăng ký, đăng nhập JWT, hồ sơ, mật khẩu |
| Địa chỉ & Bản tin | `/api/addresses` (GET/POST/PUT/DELETE/`default`), `/api/newsletter/subscribe` | Sổ địa chỉ nhận hàng & đăng ký bản tin |
| Sản phẩm & Danh mục | `/api/categories`, `/api/products`, `/api/products/{id}`, `/api/products/{id}/evaluations` | Hiển thị, lọc, phân trang 12 SP, chi tiết & đánh giá |
| Giỏ hàng | `/api/cart`, `/api/cart/items` (POST/PUT/DELETE), `/api/cart/merge` | Thao tác giỏ hàng server & gộp giỏ sau đăng nhập |
| Khuyến mãi (Khách) | `/api/vouchers`, `/api/vouchers/apply`, `/api/promotions/validate`, `/api/promotions/mine` | Lấy danh sách & kiểm tra hợp lệ 9 bước |
| Đơn hàng & Thanh toán | `/api/orders/checkout`, `/api/orders`, `/api/orders/history`, `/api/orders/{id}`, `/cancel`, `/confirm-received`, `/returns`, `/invoice`, `/api/payments/status/{orderCode}`, `/api/payments/payos-webhook` | Đặt hàng COD/PayOS, webhook, hủy, hoàn tất, trả hàng, hóa đơn |
| Hội viên & Thông báo | `/api/membership/me`, `/points`, `/vouchers`, `/preferences`, `/birthday-voucher`, `/reorder/{orderId}`, `/api/notifications/*`, `/hubs/notifications` | Hạng, điểm FIFO, đổi voucher, mua lại, thông báo SignalR |
| Quản trị Admin | `/api/admin/profile`, `/dashboard`, `/reports/revenue`, `/upload`, `/products/*`, `/categories/*`, `/orders/*`, `/customers/*`, `/promotions/*`, `/membership/*`, `/evaluations/*`, `/returns/*`, `/refunds/*`, `/roles/*`, `/admin-users/*`, `/audit-log` | Toàn bộ API quản trị được bảo vệ bởi `AdminGuard` |

---

## Chương 6 — Yêu cầu phi chức năng

1. **Bảo mật & Toàn vẹn phiên:**
   - Mật khẩu băm bằng BCrypt; JWT ký HMAC-SHA256 thời hạn 1 giờ; `TokenVersion` kiểm tra ở tầng `Auth` và `AdminGuard` giúp thu hồi quyền truy cập ngay lập tức khi khóa tài khoản hoặc đổi vai trò.
   - Mọi webhook PayOS bắt buộc xác minh chữ ký `HMAC-SHA256` trước khi trừ kho.
2. **Toàn vẹn dữ liệu & Xử lý đồng thời (ACID):**
   - Toàn bộ luồng `CheckoutCommandHandler`, `CancelOrderCommandHandler`, `ChangeOrderStatusCommandHandler`, `PayOSWebhookCommandHandler`, `ResolveReturnRequestCommandHandler` đều bọc trong `BeginTransactionAsync` kèm `CreateExecutionStrategy()`.
   - Hỗ trợ `IdempotencyKey` khi checkout và cơ chế idempotent cho `ReleaseOrderBenefitsAsync` (tránh hoàn điểm / nhả voucher 2 lần) và `ApplyCompletionAsync` (tránh cộng điểm 2 lần).
3. **Hiệu năng & Bộ nhớ đệm:**
   - `ResilientCacheService` giảm tải truy vấn cho danh sách danh mục và sản phẩm; phía Frontend phân trang 12 sản phẩm/trang, phía Admin phân trang 10–20 dòng/trang.
4. **Kiểm thử tự động:**
   - Bộ kiểm thử đơn vị & tích hợp chạy trên Vitest: `200` test pass cho khu vực Admin (`src/Admin`) và `136` test pass cho Website Khách hàng (`src/Frontend` qua `npm run test:web`), kèm kiểm tra build `tsc --noEmit` và `vite build`.
