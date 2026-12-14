# Hướng Dẫn Đọc Hiểu Luồng Code & Cẩm Nang Thuyết Trình Hệ Thống DAFL

> **Mục tiêu của tài liệu này:** Giúp bạn nắm toàn bộ bản đồ mã nguồn dự án **DAFL Store** để tự tin trả lời khi giảng viên / hội đồng hỏi: *"Chức năng này chạy qua những file nào? Hàm nào xử lý logic khuyến mãi / trừ kho / phân quyền? Frontend với Admin gọi Backend bằng cách nào?"*

---

## Mục lục

1. [Phần 1 — Tổng quan kiến trúc & Quy luật đọc code trong 30 giây](#phần-1--tổng-quan-kiến-trúc--quy-luật-đọc-code-trong-30-giây)
2. [Phần 2 — Giải phẫu CHI TIẾT Luồng Khuyến Mãi (Voucher): File nào? Hàm nào?](#phần-2--giải-phẫu-chi-tiết-luồng-khuyến-mãi-voucher-file-nào-hàm-nào)
3. [Phần 3 — Bản đồ 8 luồng nghiệp vụ trọng tâm (Khách hàng & Admin)](#phần-3--bản-đồ-8-luồng-nghiệp-vụ-trọng-tâm-khách-hàng--admin)
4. [Phần 4 — Kịch bản Demo 5 phút & 15 Câu hỏi giảng viên hay hỏi nhất](#phần-4--kịch-bản-demo-5-phút--15-câu-hỏi-giảng-viên-hay-hỏi-nhất)

---

## Phần 1 — Tổng quan kiến trúc & Quy luật đọc code trong 30 giây

### 1.1. Dự án chia làm 4 thư mục code chính trong `src/`

| Thư mục | Vai trò | Cổng chạy | Ghi chú dễ nhớ |
|---|---|---|---|
| `src/Frontend/` | Website khách hàng | `:3000` | Nơi khách xem sản phẩm, thêm giỏ, nhập mã giảm giá, thanh toán, theo dõi đơn |
| `src/Admin/` | Trang quản trị Admin | `:3001` | Chạy tách riêng hoàn toàn khỏi trang khách, quản lý sản phẩm, đơn, khuyến mãi, RBAC |
| `src/Shared/` | Code dùng chung cho Frontend & Admin | — | Gồm `api.ts` (hàm `apiJson`/`apiFetch` tự gắn JWT), `AuthModal.tsx`, `types.ts` |
| `src/Backend/` | API .NET 8 + Logic nghiệp vụ | `:5000` | Nhận request tại `Program.cs`, đẩy qua **MediatR** vào các thư mục trong `Features/` |

### 1.2. Đường đi của 1 lần bấm nút từ giao diện xuống Database

```mermaid
flowchart LR
    UI["1. Nút bấm React (Frontend / Admin)"] --> API["2. apiJson() (src/Shared/utils/api.ts)"]
    API -->|"Gửi JWT Bearer"| EP["3. Endpoint trong Program.cs"]
    EP --> MED["4. IMediator.Send(Command / Query)"]
    MED --> VAL["5. FluentValidation Validator"]
    VAL --> HDL["6. Handler trong Features/..."]
    HDL --> DB["7. AppDbContext (EF Core) -> PostgreSQL"]
```

**Mẹo đọc code cực nhanh (quy luật Vertical Slice Architecture):**
- Thay vì chia lộn xộn kiểu MVC cũ, mỗi chức năng ở `src/Backend/Features/` đi thành **1 bộ 3 thành phần nằm cạnh nhau**:
  1. **Command / Query (`record`):** Dữ liệu đầu vào (VD: `CreatePromotionCommand`).
  2. **Validator (`AbstractValidator<...>`):** Kiểm tra hợp lệ đầu vào (VD: `% giảm phải từ 1 đến 100`).
  3. **Handler (`...Handler.Handle`):** Hàm xử lý nghiệp vụ thật sự và lưu xuống `AppDbContext`.

---

## Phần 2 — Giải phẫu CHI TIẾT Luồng Khuyến Mãi (Voucher): File nào? Hàm nào?

Nếu giảng viên hỏi **"Chức năng khuyến mãi viết ở đâu, những hàm nào xử lý từ lúc Admin tạo đến lúc Khách áp mã và trừ lượt?"**, bạn chỉ cần nhớ đúng **6 file** dưới đây:

| Phía | File | Nhiệm vụ chính |
|---|---|---|
| **Admin UI** | `src/Admin/src/components/admin/AdminForms.tsx` (`PromoForm`) & `PromoPages.tsx` | Form tạo/sửa khuyến mãi, trang chi tiết `PromoDetailPage` & lịch sử dùng `PromoUsagesPage` |
| **Admin Backend** | `src/Backend/Features/Admin/AdminPromotionFeatures.cs` | Tạo (Nháp), Sửa, Kích hoạt, Tắt khẩn cấp, Xóa, Xem lịch sử sử dụng |
| **Khách UI** | `src/Frontend/src/components/cart/VoucherSection.tsx` & `src/Frontend/src/App.tsx` | Ô nhập mã / chip chọn nhanh voucher, gọi API kiểm tra và gửi mã khi thanh toán |
| **Khách Backend (Preview)** | `src/Backend/Features/Vouchers/VoucherFeatures.cs` & `Promotions/PromotionFeatures.cs` | Lấy danh sách mã còn hiệu lực và kiểm tra thử số tiền giảm trước khi đặt |
| **Bộ quy tắc 9 bước** | `src/Backend/Features/Promotions/PromotionValidation.cs` (`ValidateAsync`) | Hàm kiểm tra điều kiện voucher chuẩn dùng chung khi áp mã & thanh toán |
| **Chốt đơn & Nhả lượt** | `CheckoutCommand.cs` & `MembershipService.cs` (`ReleaseOrderBenefitsAsync`) | Trừ `UsedCount`, ghi bảng `PromotionUsages`, và hoàn lượt khi hủy/hết hạn đơn |

### 2.1. Vòng đời trạng thái khuyến mãi phía Admin

```mermaid
stateDiagram-v2
    [*] --> Draft : Admin tạo mới (Nháp)
    Draft --> Active : ActivatePromotionCommand (Kích hoạt)
    Draft --> [*] : DeletePromotionCommand (Chỉ xóa được khi Nháp & UsedCount = 0)
    Active --> Disabled : DisablePromotionCommand (Tắt khẩn cấp + Lý do)
    Active --> Expired : Quá ExpiryDate
    Disabled --> Active : Kích hoạt lại (nếu chưa quá hạn)
```

#### Danh sách các hàm Backend quản lý Khuyến mãi (`src/Backend/Features/Admin/AdminPromotionFeatures.cs`)

| Thao tác trên Admin UI | API Route (`Program.cs`) | Command & Validator | Handler thực thi | Luật nghiệp vụ quan trọng khi thuyết trình |
|---|---|---|---|---|
| Tạo khuyến mãi mới | `POST /api/admin/promotions` | `CreatePromotionCommand` + `CreatePromotionCommandValidator` | `CreatePromotionCommandHandler.Handle` | Luôn tạo ở trạng thái **`Draft` (`IsActive = false`)**, chuẩn hóa mã viết hoa, kiểm tra `Percentage` (1–100%), phạm vi `All`/`Category`/`Product`. |
| Xem danh sách KM | `GET /api/admin/promotions` | `ListPromotionsQuery` | `ListPromotionsQueryHandler.Handle` | Lọc theo trạng thái, sắp xếp mới nhất trước. |
| Kích hoạt KM | `POST /api/admin/promotions/{id}/activate` | `ActivatePromotionCommand` | `ActivatePromotionCommandHandler.Handle` | Chuyển `Draft`/`Disabled` → `Active` (`IsActive = true`). Chặn nếu đã `Expired` hoặc quá `ExpiryDate`. |
| Chỉnh sửa KM | `PUT /api/admin/promotions/{id}` | `UpdatePromotionCommand` + `UpdatePromotionCommandValidator` | `UpdatePromotionCommandHandler.Handle` | **Điểm ăn điểm khi thuyết trình:** Nếu đang `Draft` cho sửa mọi trường; nhưng nếu đã **`Active`** chỉ cho **tăng `MaxUses`** hoặc **kéo dài `ExpiryDate`**, cấm giảm lượt/rút ngắn hạn để bảo vệ khách đang thanh toán! |
| Tắt khẩn cấp | `POST /api/admin/promotions/{id}/disable` | `DisablePromotionCommand` + `DisablePromotionCommandValidator` | `DisablePromotionCommandHandler.Handle` | Bắt buộc nhập `Reason` (`DisabledReason`), đổi `Status = "Disabled"`, `IsActive = false`. Đơn đã đặt trước đó vẫn giữ nguyên số giảm giá. |
| Xóa KM | `DELETE /api/admin/promotions/{id}` | `DeletePromotionCommand` | `DeletePromotionCommandHandler.Handle` | **Chỉ xóa được khi `Status == "Draft"` và `UsedCount == 0`**. Đã từng chạy thì phải dùng *Tắt khẩn cấp* để giữ lịch sử đơn hàng. |
| Xem lịch sử sử dụng | `GET /api/admin/promotions/{id}/usage` | `ListPromotionUsageQuery` | `ListPromotionUsageQueryHandler.Handle` | Join bảng `PromotionUsages`, `Users`, `Orders` trả về: Mã đơn, Email khách, Số tiền giảm, Thời gian sử dụng. |

> **Frontend Admin tương ứng:** Form trong `AdminForms.tsx` (`PromoForm`), trang chi tiết & lượt dùng trong `PromoPages.tsx` (`PromoDetailPage`, `PromoUsagesPage`).

---

### 2.2. Luồng Khách hàng áp mã & tính tiền giảm giá

```mermaid
flowchart TD
    A["Khách mở Giỏ hàng / Checkout (VoucherSection.tsx)"] --> B["handleApplyVoucher() trong App.tsx"]
    B --> C["POST /api/vouchers/apply hoặc /api/promotions/validate"]
    C --> D["PromotionValidation.ValidateAsync() - 9 bước kiểm tra"]
    D -->|Lỗi| E["Trả về câu lỗi cụ thể (hết hạn / chưa đủ tiền / sai hạng...)"]
    D -->|Hợp lệ| F["Hiển thị số tiền giảm dự kiến (KHÔNG trừ lượt ở đây)"]
    F --> G["Khách bấm Đặt hàng -> POST /api/orders/checkout"]
    G --> H["CheckoutCommandHandler.Handle() chạy trong DB Transaction"]
    H --> I["Kiểm tra lại mã + Tính DiscountAmount + Tăng UsedCount++ + Ghi PromotionUsage"]
```

#### Danh sách các hàm phía Khách hàng xử lý Voucher:

1. **Lấy danh sách mã hiển thị ngoài giao diện:**
   - Frontend: `fetchVouchers()` trong `src/Frontend/src/App.tsx` (gọi `GET /api/vouchers`).
   - Backend: `GetVouchersQueryHandler.Handle` trong `src/Backend/Features/Vouchers/VoucherFeatures.cs` (lấy các voucher `IsActive == true` và chưa hết hạn).
   - Ngoài ra khi đã đăng nhập, `/api/promotions/mine` gọi `GetMyVouchersQueryHandler` (`MembershipFeatures.cs`) để lấy thêm voucher cá nhân tặng riêng cho user (`OwnerUserId`).

2. **Kiểm tra & tính số tiền giảm khi khách bấm "Áp dụng":**
   - Frontend: `VoucherSection.tsx` gọi `handleApplyVoucher(codeToApply)` trong `src/Frontend/src/App.tsx`.
   - Backend (luồng cũ đang gắn trực tiếp với `VoucherSection`): `ApplyVoucherCommandHandler.Handle` (`POST /api/vouchers/apply` trong `VoucherFeatures.cs`).
   - Backend (luồng kiểm tra đầy đủ cả **1 mã tiền hàng + 1 mã freeship**): `ValidateVoucherCommandHandler.Handle` (`POST /api/promotions/validate` trong `PromotionFeatures.cs`) gọi thẳng hàm dùng chung **`PromotionValidation.ValidateAsync(...)`** trong `src/Backend/Features/Promotions/PromotionValidation.cs`.

3. **9 bước kiểm tra bên trong hàm `PromotionValidation.ValidateAsync(...)` (`PromotionValidation.cs`):**
   - **Bước 1:** Kiểm tra mã tồn tại, `IsActive == true`, `Status == "Active"`, và nếu có `OwnerUserId` thì phải đúng chủ sở hữu.
   - **Bước 2:** Kiểm tra `StartDate <= DateTime.UtcNow < ExpiryDate`.
   - **Bước 3:** Kiểm tra tổng lượt dùng `UsedCount < MaxUses`.
   - **Bước 4:** Kiểm tra lượt/người trong bảng `PromotionUsages` (`usedByUser < MaxUsesPerUser`).
   - **Bước 5:** Kiểm tra `subTotal >= MinOrderAmount`.
   - **Bước 6:** Kiểm tra phạm vi sản phẩm (`All`, `Category`, `Product`) — tính riêng `eligibleSubTotal` của những món hợp lệ trong giỏ.
   - **Bước 7:** Kiểm tra hạng hội viên tối thiểu (`MinTier`) qua `MembershipService.TierRank(...)`.
   - **Bước 8:** Chống cộng dồn sai quy tắc — tối đa **1 voucher tiền hàng + 1 voucher freeship** (`isFreeShipSlot`).
   - **Bước 9:** Tính tiền giảm và **kẹp trần**:
     - `Percentage`: `eligibleSubTotal * (DiscountValue / 100)`, nếu vượt `MaxDiscountAmount` thì cắt về `MaxDiscountAmount`.
     - `Fixed`: giảm đúng `DiscountValue`.
     - `FreeShip`: giảm tối đa bằng `DiscountValue` (hoặc 25.000₫) và không vượt quá phí ship.
     - `FORDEV`: mã test PayOS đưa tổng thanh toán về đúng `2.000₫`.
     - Cuối cùng kẹp `discount = Math.Min(discount, eligibleSubTotal)` để **không bao giờ âm tiền hàng**.

4. **Chốt trừ lượt & hoàn lượt khi đặt/hủy đơn:**
   - Trong `CheckoutCommandHandler.Handle` (`src/Backend/Features/Orders/Checkout/CheckoutCommand.cs`): Sau khi tạo `Order` thành công trong cùng **Transaction**, code tăng `appliedVoucher.UsedCount++` (và `appliedFreeShipVoucher.UsedCount++` nếu có) đồng thời chèn dòng mới vào `PromotionUsages`.
   - Khi khách hủy đơn (`CancelOrderCommandHandler`), Admin duyệt trả hàng (`ResolveReturnRequestCommandHandler`), hoặc đơn PayOS quá 15 phút bị dọn (`ReservationCleanupWorker`): hệ thống đều gọi **`MembershipService.ReleaseOrderBenefitsAsync(...)`** (`MembershipService.cs`) để tìm dòng trong `PromotionUsages` của đơn đó, giảm `voucher.UsedCount--`, xóa bản ghi `PromotionUsage` → **không bao giờ bị trừ oan lượt dùng** và chạy nhiều lần cũng không bị giảm âm (**idempotent**).

---

## Phần 3 — Bản đồ 8 luồng nghiệp vụ trọng tâm (Khách hàng & Admin)

### 3.1. Xác thực, JWT & Phân quyền RBAC tách biệt Khách hàng
- **Đăng nhập & Mật khẩu:**
  - Frontend/Admin dùng chung `src/Shared/components/auth/AuthModal.tsx` gọi `handleLogin` / `handleRegister`.
  - Backend xử lý ở `src/Backend/Features/Auth/AuthCommands.cs` (`LoginCommandHandler`, `RegisterCommandHandler`, `PasswordPolicy.Validate`) và phát JWT từ `JwtService.cs` (hạn 1 giờ, gắn `TokenVersion`).
- **Bảo vệ cửa vào Admin (`src/Backend/Features/Admin/AdminGuard.cs`):**
  - Mọi endpoint `/api/admin/*` gọi `AdminGuard.RequireSuperAdminAsync(httpContext, dbContext)`: kiểm tra JWT hợp lệ, tài khoản chưa bị khóa (`!IsLocked`), khớp `TokenVersion`, `Role` phải là `"SuperAdmin"` hoặc `"AdminStaff"`, và `AdminRole` gán kèm (nếu có) đang `IsActive == true`. Tài khoản `"Customer"` bị trả `HTTP 403`.
- **Quản lý Vai trò & Quản trị viên (tách biệt hẳn khỏi Khách hàng):**
  - Backend: `src/Backend/Features/Admin/AdminRbacFeatures.cs` (`AdminRbacCatalog` khai báo 5 nhóm / 12 phân hệ thật, `CreateAdminRoleCommandHandler`, `UpdateAdminRoleCommandHandler`, `DeleteAdminRoleCommandHandler`, `CreateAdminUserCommandHandler`, `UpdateAdminUserCommandHandler`).
  - Frontend Admin: `src/Admin/src/components/admin/RolesPages.tsx` (`RolesListSection`, `RoleFormPage` ma trận 5 cột `XEM | CHI TIẾT | THÊM MỚI | CHỈNH SỬA | XÓA`, `AdminUsersSection`).
  - Frontend Customer Management: chỉ quản lý `Role == "Customer"` trong `AdminPage.tsx` & `AdminFeatures.cs` (`ListCustomersQueryHandler`, `LockCustomerCommandHandler`, `UnlockCustomerCommandHandler`).

### 3.2. Sản phẩm, Bộ lọc & Danh mục
- **Khách hàng:** `CatalogSection.tsx` & `CategoryFilter.tsx` (thanh tab 1 hàng tối giản + cột lọc bên trái gồm Khoảng giá & Danh mục) gọi `fetchProductsPage()` -> `GET /api/products` -> `ListProductsQueryHandler` (`ListProductsQuery.cs`). Trang chi tiết gọi `loadProductDetailById()` -> `GetProductDetailQueryHandler` (`ProductDetailAndEvaluations.cs`).
- **Admin:** `ProductPages.tsx` & `AdminForms.tsx` (`ProductForm`) gọi `CreateProductCommandHandler`, `UpdateProductCommandHandler`, `DeleteProductCommandHandler` (`AdminFeatures.cs`); ảnh upload qua `POST /api/admin/upload` trong `Program.cs`. Xóa sản phẩm là xóa mềm (`IsDeleted`/`IsActive`) nếu đã phát sinh đơn hàng để giữ hóa đơn cũ.

### 3.3. Giỏ hàng Guest vs User & Merge khi đăng nhập
- Chưa đăng nhập: giỏ lưu ở `localStorage` (`GUEST_CART_STORAGE_KEY = 'dafl_guest_cart'`), được làm mới giá từ server bởi `syncGuestCartFromServer()` (`App.tsx`).
- Vừa đăng nhập xong: `App.tsx` gọi `POST /api/cart/merge` -> `MergeCartCommandHandler` (`CartFeatures.cs`) gộp số lượng với giỏ DB hiện có (kẹp không vượt quá `Stock - ReservedStock`), rồi xóa giỏ tạm trên trình duyệt.

### 3.4. Đặt hàng, Thanh toán COD vs PayOS & Giữ chỗ kho 15 phút
- Hàm cốt lõi: **`CheckoutCommandHandler.Handle(...)`** trong `src/Backend/Features/Orders/Checkout/CheckoutCommand.cs`.
- Công thức kiểm tra tồn kho luôn là: `availableStock = product.Stock - product.ReservedStock`.
- **Nếu chọn COD:** Trừ `product.Stock -= qty` ngay, đặt `StockDeducted = true`, `Status = OrderStatus.Pending` (*Chờ xác nhận*).
- **Nếu chọn PayOS:** Chưa trừ `Stock` mà cộng `product.ReservedStock += qty` (giữ chỗ **15 phút**), gọi `IPayOSService` (`PayOSService.cs`) lấy link QR.
- Khi khách thanh toán xong, PayOS gọi vào `POST /api/payments/payos-webhook` -> **`PayOSWebhookCommandHandler.Handle(...)`**: kiểm tra chữ ký `VerifyWebhookSignature`, đổi đơn sang `Paid`, chuyển `ReservedStock` thành trừ `Stock` thật (`Stock -= qty; ReservedStock -= qty; StockDeducted = true`).
- Nếu sau **15 phút** khách vẫn chưa trả tiền: Background worker **`ReservationCleanupWorker.ExecuteAsync(...)`** (quét mỗi 60 giây) tìm đơn `Pending + PayOS + ExpiresAt <= now`, trả lại `ReservedStock`, gọi `ReleaseOrderBenefitsAsync` nhả voucher/điểm, chuyển đơn sang `Expired`.

### 3.5. Máy trạng thái Đơn hàng, Hủy đơn & Hoàn tất
- Toàn bộ chuyển trạng thái phải đi qua **`OrderStateMachine.Allowed`** (`src/Backend/Features/Admin/AdminGuard.cs`).
- Admin đổi trạng thái tại `OrderDetailPage.tsx` -> `ChangeOrderStatusCommandHandler` (`AdminOrderFeatures.cs`): chuyển sang `Shipping` bắt buộc có `Carrier` và `TrackingCode` (6–30 ký tự); giao xong COD (`Delivered`) mới ghi nhận `PaymentTransaction`.
- Khách hủy đơn: `handleCancelOrder()` -> `CancelOrderCommandHandler` (`CancelOrderCommand.cs`) kiểm tra `OrderStateMachine.CustomerCanCancel`, hoàn kho (`Stock` hoặc `ReservedStock`) và gọi `ReleaseOrderBenefitsAsync`.
- Khách bấm "Đã nhận hàng" (`POST /api/orders/{id}/confirm-received`) hoặc Admin chuyển sang `Completed`: chạy **`OrderCompletion.ApplyCompletionAsync(...)`** (`OrderCompletion.cs`) để cộng điểm thưởng, cộng `TotalSpent12m` và tự động nâng hạng nếu đạt ngưỡng.

### 3.6. Hội viên & Tích điểm FIFO 12 tháng
- Toàn bộ logic nằm tập trung trong **`MembershipService`** (`src/Backend/Features/Membership/MembershipService.cs`):
  - `AvailablePointsAsync`: Cộng các lô `PointTransactions` còn `RemainingPoints > 0` và chưa hết hạn.
  - `UsePointsAsync` / `DeductFromLotsAsync`: Tiêu điểm theo thứ tự **FIFO (`OrderBy(ExpiresAt).ThenBy(CreatedAt)`)** — điểm sắp hết hạn trừ trước.
  - `EarnPointsFor`: Tính điểm khi `Completed` theo `Floor(goodsAfterDiscount / SpendPerPoint)` (hạn 12 tháng).
  - `RefundPoints` / `RevokeEarnedPointsAsync`: Hoàn điểm khi hủy đơn, hoặc trừ lại điểm đã cộng nếu khách trả hàng sau khi đã hoàn tất.

### 3.7. Dashboard & Báo cáo doanh thu Admin
- Giao diện `src/Admin/src/components/admin/Dashboard.tsx` gọi song song `GET /api/admin/dashboard` (`GetAdminDashboardQueryHandler`) và `GET /api/admin/reports/revenue` (`GetRevenueReportQueryHandler` trong `AdminFeatures.cs`), kèm tính kỳ trước (`prevRange`) để hiển thị `% tăng/giảm` và vẽ biểu đồ Recharts + bảng phân trang 10 dòng/trang.

### 3.8. Thông báo Real-time (SignalR + Kafka) & Nhật ký hệ thống
- `KafkaProducer.cs` đẩy sự kiện (đăng nhập, thanh toán thành công...) lên Kafka topic; `KafkaConsumerWorker.cs` lắng nghe và điều phối thông báo; `NotificationHub.cs` bắn tin tức thời xuống chuông thông báo trên Header Website Khách hàng.
- Các thao tác nhạy cảm của Admin (khóa khách hàng, đổi trạng thái đơn, điều chỉnh điểm, đổi phân quyền...) gọi `AdminGuard.WriteAuditAsync(...)` lưu dấu vết (`BeforeJson`/`AfterJson`/IP) vào bảng `AuditLogs`.

---

## Phần 4 — Kịch bản Demo 5 phút & 15 Câu hỏi giảng viên hay hỏi nhất

### 4.1. Kịch bản Demo mạch lạc 5 phút trên máy (E2E hoàn chỉnh)

1. **Phút 1 — Website Khách hàng (`http://localhost:3000`):** Giới thiệu giao diện mỹ phẩm DAFL, bấm thử các tab danh mục 1 hàng (`Son môi`, `Chăm sóc da`...), lọc khoảng giá bên trái và tìm kiếm.
2. **Phút 2 — Giỏ hàng, Khuyến mãi & Thanh toán:** Đăng nhập `demo@dafl.vn` / `Password123!`, thêm sản phẩm vào giỏ, nhập/chọn mã giảm giá (`DAFL10`...) thấy tiền giảm cập nhật trực tiếp, chọn dùng điểm (nếu có), chọn địa chỉ Việt Nam 3 cấp và đặt hàng COD → hiện trang Đặt hàng thành công với mã `DH{ngày}-xxxx`.
3. **Phút 3 — Trang quản trị Admin (`http://localhost:3001/admin`):** Đăng nhập `admin@dafl.vn` / `Admin@123`. Mở **Tổng quan (Dashboard)** xem số đơn và bảng doanh thu phân trang + lọc `Từ ngày – Đến ngày`.
4. **Phút 4 — Vận hành Đơn hàng & Khuyến mãi:** Vào **Đơn hàng** → mở chi tiết đơn vừa đặt → chuyển trạng thái (`Chờ xác nhận` → `Đã xác nhận` → `Đang chuẩn bị` → `Đang giao hàng` có nhập ĐVVC + mã vận đơn). Sang **Khuyến mãi** → xem số `Đã dùng` tăng lên 1 và bấm icon **Lượt sử dụng** để thấy đúng mã đơn + email khách vừa dùng.
5. **Phút 5 — Phân quyền RBAC & Nhật ký:** Vào **Hệ thống → Vai trò & Phân quyền** → mở biểu mẫu *Thêm mới* cho thấy ma trận `XEM | CHI TIẾT | THÊM MỚI | CHỈNH SỬA | XÓA` trên các phân hệ Admin (tách biệt hoàn toàn khỏi tab Khách hàng), và kết thúc bằng **Nhật ký hệ thống** chứng minh mọi hành động đều có log.

---

### 4.2. 15 Câu hỏi bảo vệ giảng viên hay hỏi nhất (Q&A Cheat Sheet)

1. **Hỏi: Kiến trúc Backend của em dùng mô hình gì?**  
   *Trả lời:* Dạ em dùng **Vertical Slice Architecture kết hợp MediatR** (trong `src/Backend/Features/`) thay vì chia Controller–Service truyền thống. Mỗi tính năng gồm `Command/Query + Validator + Handler` nằm cùng chỗ nên rất dễ bảo trì và kiểm soát Transaction.

2. **Hỏi: Nếu 2 người cùng bấm mua món cuối cùng hoặc khách bấm Đặt hàng 2 lần liên tiếp thì xử lý sao?**  
   *Trả lời:* Trong `CheckoutCommandHandler.Handle` (`CheckoutCommand.cs`), em dùng **Database Transaction** để kiểm tra `Stock - ReservedStock` và trừ kho nguyên tử, kết hợp **`IdempotencyKey`** (gửi từ Frontend) để nếu mạng lag bấm 2 lần thì hệ thống trả lại đúng đơn đã tạo chứ không sinh 2 đơn.

3. **Hỏi: Thanh toán COD và PayOS khác nhau chỗ nào trong cách trừ tồn kho?**  
   *Trả lời:* COD trừ `Stock` ngay lúc đặt (`StockDeducted = true`). Còn PayOS mới chỉ cộng vào **`ReservedStock`** (giữ chỗ 15 phút). Khi PayOS gọi Webhook (`PayOSWebhookCommandHandler`) báo trả tiền thành công thì mới trừ `Stock` thật và giảm `ReservedStock`; nếu quá 15 phút không trả tiền thì `ReservationCleanupWorker` tự chạy mỗi 60 giây để nhả giữ chỗ.

4. **Hỏi: Webhook của PayOS có sợ người lạ giả mạo gọi vào để kích hoạt đơn miễn phí không?**  
   *Trả lời:* Không ạ, dòng đầu tiên của `PayOSWebhookCommandHandler` gọi `_payOSService.VerifyWebhookSignature(payload)` để kiểm tra chữ ký **HMAC-SHA256**, sai chữ ký là từ chối ngay; và kiểm tra idempotent nếu đơn đã `Paid` thì không trừ kho lần hai.

5. **Hỏi: Logic khuyến mãi nằm ở đâu? Kiểm tra những điều kiện nào?**  
   *Trả lời:* Toàn bộ 9 bước kiểm tra nằm ở hàm **`PromotionValidation.ValidateAsync`** (`src/Backend/Features/Promotions/PromotionValidation.cs`): kiểm tra trạng thái Active, chủ sở hữu, ngày hiệu lực, tổng lượt, lượt/user, đơn tối thiểu, phạm vi danh mục/sản phẩm, hạng hội viên, chống cộng dồn sai, và kẹp trần giảm tối đa.

6. **Hỏi: Khi khách đang nhập mã giảm giá ở Giỏ hàng nhưng chưa đặt, hệ thống có trừ lượt dùng không?**  
   *Trả lời:* Không ạ. Hàm `ValidateVoucherCommandHandler` (`PromotionFeatures.cs`) chỉ kiểm tra và tính tiền giảm hiển thị trước. Chỉ khi khách đặt hàng thành công trong `CheckoutCommandHandler.Handle` thì mới tăng `UsedCount++` và ghi bản ghi vào bảng `PromotionUsages`.

7. **Hỏi: Tại sao Admin không được sửa giá trị giảm hoặc xóa voucher đang chạy?**  
   *Trả lời:* Em thiết kế vòng đời chặt trong `AdminPromotionFeatures.cs`: chỉ khi ở trạng thái `Nháp (Draft)` chưa có lượt dùng mới được sửa toàn bộ hoặc xóa (`DeletePromotionCommandHandler`). Khi đã `Active`, `UpdatePromotionCommandHandler` chỉ cho tăng thêm lượt hoặc kéo dài hạn, muốn dừng gấp phải dùng *Tắt khẩn cấp* kèm lý do để không làm sai lệch lịch sử giảm giá trên các đơn hàng cũ.

8. **Hỏi: Khách hủy đơn có dùng mã giảm giá và điểm thưởng thì xử lý thế nào?**  
   *Trả lời:* Trong `CancelOrderCommandHandler` (`CancelOrderCommand.cs`), ngoài việc hoàn kho, hệ thống gọi **`MembershipService.ReleaseOrderBenefitsAsync`** để xóa bản ghi `PromotionUsages`, giảm lại `UsedCount--`, và tạo giao dịch `REFUND` hoàn lại số điểm đã tiêu (có kiểm tra để không bao giờ hoàn trùng 2 lần).

9. **Hỏi: Điểm thưởng hội viên tích lũy và tiêu dùng theo quy tắc nào?**  
   *Trả lời:* Chỉ khi đơn đạt trạng thái `Completed` (`OrderCompletion.ApplyCompletionAsync`), hệ thống mới cộng điểm và xét lên hạng. Khi tiêu điểm (`1 điểm = 1.000₫`), hàm `MembershipService.DeductFromLotsAsync` trừ theo **FIFO (lô điểm nào sắp hết hạn 12 tháng thì trừ trước)** và giới hạn phần trăm tối đa theo hạng (`Thường 10%`, `Bạc 15%`, `Vàng 20%`, `Kim cương 30%`).

10. **Hỏi: Làm sao đảm bảo Admin không thể tự nhảy cóc trạng thái đơn hàng bừa bãi (VD: từ Đang giao quay ngược về Chờ xác nhận)?**  
    *Trả lời:* Em viết một máy trạng thái tập trung trong **`OrderStateMachine.Allowed`** (`AdminGuard.cs`). Mọi API đổi trạng thái đều phải gọi `OrderStateMachine.CanTransition(from, to)`; riêng chuyển sang `Shipping` bắt buộc nhập đơn vị vận chuyển và mã vận đơn từ 6–30 ký tự.

11. **Hỏi: Nếu khách hàng đăng nhập bằng tài khoản thường rồi cố tình gọi API `/api/admin/...` thì sao?**  
    *Trả lời:* Tất cả các route `/api/admin/*` trong `Program.cs` đều gọi **`AdminGuard.RequireSuperAdminAsync`**. Nếu `Role` là `Customer`, Backend chặn ngay lập tức với mã `HTTP 403`. Trang Admin cũng chạy trên container và cổng riêng (`3001`), tách khỏi trang khách (`3000`).

12. **Hỏi: Khi Admin khóa tài khoản của một khách hàng đang đăng nhập sẵn, JWT cũ của họ vẫn còn hạn 1 giờ thì sao?**  
    *Trả lời:* Em dùng cơ chế **`TokenVersion`**: khi khóa tài khoản (`LockCustomerCommandHandler`) hoặc đổi quyền (`UpdateAdminUserCommandHandler`), hệ thống tăng `TokenVersion++` trong DB. Các API xác thực kiểm tra `TokenVersion` trong JWT không khớp DB sẽ thu hồi phiên (`401`) ngay lập tức mà không cần đợi hết 1 giờ.

13. **Hỏi: Em phân quyền Admin như thế nào để không bị nhầm lẫn với Khách hàng?**  
    *Trả lời:* Khách hàng chỉ quản lý ở mục `Quản trị → Khách hàng` (`Role = Customer`, `AdminRoleId = NULL`). Còn phân quyền quản trị nằm riêng ở `Hệ thống → Vai trò & Phân quyền` (bảng `AdminRoles` lưu ma trận `XEM/CHI TIẾT/THÊM MỚI/CHỈNH SỬA/XÓA` theo 12 phân hệ trong `AdminRbacCatalog`) và `Hệ thống → Quản trị viên` (`AdminRbacFeatures.cs`).

14. **Hỏi: Giao diện khi khách chưa đăng nhập thêm đồ vào giỏ, xong mới đăng nhập thì giỏ hàng có bị mất không?**  
    *Trả lời:* Không ạ. Lúc chưa đăng nhập giỏ lưu tạm ở `localStorage` (`dafl_guest_cart`). Ngay khi đăng nhập thành công trong `App.tsx`, Frontend gọi `POST /api/cart/merge` (`MergeCartCommandHandler` trong `CartFeatures.cs`) để gộp toàn bộ sản phẩm vào giỏ hàng server trong PostgreSQL rồi mới xóa giỏ tạm.

15. **Hỏi: Dự án đã kiểm thử (Testing) như thế nào?**  
    *Trả lời:* Em chạy đầy đủ kiểm thử tự động trên Vitest cho cả hai ứng dụng: khu vực Admin có **200/200 test pass** (test phân trang, dashboard, đơn hàng, form sản phẩm, khuyến mãi, menu RBAC...), Website khách hàng có **136/136 test pass** (đăng nhập, lọc sản phẩm, giỏ hàng, thanh toán, hủy đơn, bản tin...), cùng kiểm tra build TypeScript + Docker Compose thực tế trên 6 container.
