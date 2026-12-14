# DAFL Store — Website Bán Hàng Mỹ Phẩm & Hệ Thống Quản Trị

DAFL Store là hệ thống thương mại điện tử bán hàng mỹ phẩm trực tuyến gồm **Website khách hàng**, **Trang quản trị Admin**, **Backend API (.NET 8)**, **API Gateway (YARP)**, **PostgreSQL 16** và **Apache Kafka**.

---

## 1. Kiến trúc hệ thống

| Thành phần | Container | Cổng | Công nghệ | Chức năng chính |
|---|---|---|---|---|
| **Website khách hàng** | `dafl-frontend` | `3000` | React + Vite + TypeScript | Mua sắm, lọc/tìm sản phẩm, giỏ hàng, thanh toán, theo dõi đơn |
| **Trang quản trị Admin** | `dafl-admin` | `3001` | React + Vite + TypeScript | Dashboard, quản lý sản phẩm, đơn hàng, khuyến mãi, RBAC phân quyền |
| **Backend API** | `dafl-backend` | `5000` (ngoài) / `8080` (Docker) | .NET 8 (MediatR, EF Core, FluentValidation) | Xử lý nghiệp vụ, xác thực JWT, phân quyền, PayOS, upload ảnh |
| **API Gateway** | `dafl-gateway` | `8080` | YARP (.NET 8) | Điều phối `/api`, `/uploads`, `/health`, `/` cho Website khách hàng |
| **Cơ sở dữ liệu** | `dafl-postgres` | `5432` | PostgreSQL 16 Alpine | Lưu dữ liệu hệ thống (`dafl_db`) |
| **Message Broker** | `dafl-kafka` | `9092` | Apache Kafka 3.7 (KRaft) | Hàng đợi sự kiện đơn hàng / thông báo |

> **Lưu ý bảo mật:** Trang quản trị Admin (`http://localhost:3001`) chạy độc lập và **không đi qua API Gateway**. Mọi API `/api/admin/*` đều được kiểm tra xác thực JWT + `TokenVersion` + trạng thái khóa + vai trò quản trị ở Backend (`AdminGuard`).

---

## 2. Chức năng chính của hệ thống

### 2.1. Website khách hàng (`http://localhost:3000`)
- **Trang chủ & Giới thiệu thương hiệu DAFL:** Banner mỹ phẩm, sản phẩm nổi bật/bán chạy/mới, đăng ký nhận bản tin (`Footer`).
- **Danh sách & Tìm kiếm sản phẩm:** Tìm theo tên/từ khóa, lọc theo danh mục (thanh tab tối giản 1 hàng), lọc theo khoảng giá có sẵn hoặc nhập tay (`Từ – Đến`), lọc còn hàng/hết hàng, sắp xếp (`Mới nhất`, `Giá tăng dần`, `Giá giảm dần`), phân trang server 12 sản phẩm/trang.
- **Chi tiết sản phẩm:** Thư viện nhiều ảnh, thông tin giá bán/giá gốc, tồn kho khả dụng, chọn số lượng, thêm giỏ hàng / mua ngay, xem & gửi đánh giá sản phẩm.
- **Giỏ hàng & Thanh toán:** Cập nhật số lượng, xóa sản phẩm, áp dụng voucher giảm giá / freeship, đổi điểm hội viên, chọn địa chỉ giao hàng, đặt hàng **COD** hoặc **PayOS**.
- **Tài khoản & Đơn hàng:** Đăng ký, đăng nhập, quên/đặt lại mật khẩu, sổ địa chỉ, theo dõi trạng thái đơn hàng theo thời gian thực, hủy đơn theo điều kiện nghiệp vụ, yêu cầu trả hàng/hoàn tiền, xem hạng & điểm hội viên (`Thường`, `Bạc`, `Vàng`, `Kim cương`), nhận thông báo.

### 2.2. Trang quản trị Admin (`http://localhost:3001`)
- **Tổng quan (Dashboard):** Chọn kỳ nhanh (`Hôm nay`, `7 ngày`, `30 ngày`, `Tháng này`, `Tùy chọn`) + lọc khoảng `Từ ngày – Đến ngày` trực tiếp trên đầu trang; theo dõi Doanh thu, Số đơn, Giá trị đơn trung bình, Khách hàng mới, Tỷ lệ hủy, biểu đồ doanh thu (có chế độ bảng phân trang 10 dòng/trang), đơn hàng theo trạng thái, top sản phẩm bán chạy, cảnh báo sắp hết hàng.
- **Bán hàng:** Quản lý **Đơn hàng** (xem chi tiết, chuyển trạng thái theo máy trạng thái, nhập vận đơn/hủy đơn), **Trả hàng & Hoàn tiền**, **Khuyến mãi** (vòng đời Nháp / Đang chạy / Tạm ngưng / Hết hạn + lịch sử lượt sử dụng).
- **Quản lý sản phẩm:** **Sản phẩm** (thêm/sửa nhiều ảnh, ẩn/hiện, xóa mềm giữ lịch sử đơn), **Danh mục**, **Đánh giá sản phẩm**.
- **Quản trị khách hàng:** Danh sách **Khách hàng** (xem hồ sơ, khóa/mở khóa), **Hội viên** (cấu hình ngưỡng hạng, tỷ lệ tích điểm, điều chỉnh điểm có lý do).
- **Hệ thống & Phân quyền (RBAC tách biệt khỏi Khách hàng):**
  - **Vai trò & Phân quyền (`/roles`):** Tạo/sửa/xóa vai trò quản trị (bảng `AdminRoles`) với ma trận quyền chi tiết (`XEM`, `CHI TIẾT`, `THÊM MỚI`, `CHỈNH SỬA`, `XÓA`) theo từng nhóm phân hệ.
  - **Quản trị viên (`/admins`):** Quản lý riêng tài khoản quản trị (`SuperAdmin` / `AdminStaff`), tạo mới quản trị viên, gán vai trò phân quyền, khóa/mở khóa tài khoản.
  - **Nhật ký hệ thống (`AuditLogs`):** Ghi nhận thao tác quan trọng của quản trị viên kèm người thực hiện, thời gian, đối tượng và thay đổi.

---

## 3. Tài khoản mặc định & Địa chỉ truy cập

| Môi trường / Vai trò | Đường dẫn | Email đăng nhập | Mật khẩu |
|---|---|---|---|
| **Website khách hàng** | `http://localhost:3000` | `demo@dafl.vn` | `Password123!` |
| **Trang quản trị Admin** | `http://localhost:3001/admin` | `admin@dafl.vn` *(hoặc gõ `admin`)* | `Admin@123` |
| **Swagger API Docs** | `http://localhost:5000/swagger` | — | — |
| **Gateway Status** | `http://localhost:8080/gateway` | — | — |

---

## 4. Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường
- **Docker Desktop** (Windows bật WSL 2) đang chạy.

### Các bước chạy toàn bộ hệ thống bằng Docker

```powershell
# 1. Tại thư mục gốc DAFL-Source (tạo .env từ mẫu nếu chưa có)
Copy-Item .env.example .env

# 2. Build và khởi động tất cả container
docker compose up -d --build

# 3. Kiểm tra trạng thái container
docker compose ps
```

Khi cập nhật mã nguồn, chỉ cần build lại các dịch vụ tương ứng:

```powershell
docker compose up -d --build backend admin frontend
```

### Chạy kiểm thử Unit/Integration (Vitest) & Build FE

```powershell
# Admin Portal (Vitest + Build)
docker run --rm -v "${PWD}\src:/work" -w /work/Admin node:20-alpine sh -c "npm run test && npm run build"

# Website khách hàng (Vitest + Build)
docker run --rm -v "${PWD}\src:/work" -w /work/Frontend node:20-alpine sh -c "npm run test:web && npm run build:web"
```

---

## 5. Hướng dẫn đăng nhập & quản trị Database PostgreSQL

### Thông số kết nối PostgreSQL
- **Host:** `localhost` *(hoặc `127.0.0.1`)*
- **Port:** `5432`
- **Database:** `dafl_db`
- **Username:** `dafl`
- **Password:** `dafl_password123`

*(Các giá trị mặc định lấy từ `docker-compose.yml`; nếu bạn có cấu hình biến `POSTGRES_*` khác trong file `.env`, dùng đúng giá trị trong `.env`.)*

### Cách 1: Kết nối bằng phần mềm giao diện (DBeaver, pgAdmin 4, DataGrip, TablePlus)
1. Đảm bảo container `dafl-postgres` đang chạy (`docker compose ps`).
2. Tạo kết nối mới loại **PostgreSQL**.
3. Nhập đầy đủ 5 thông số ở trên (`localhost`, `5432`, `dafl_db`, `dafl`, `dafl_password123`).
4. Nhấn **Test Connection** → thấy báo thành công thì **Finish / Save** để xem toàn bộ 23 bảng dữ liệu (`Users`, `AdminRoles`, `Products`, `Categories`, `Orders`, `Vouchers`, `AuditLogs`,...).

### Cách 2: Đăng nhập trực tiếp bằng dòng lệnh (`psql` trong Docker)

```powershell
# Mở phiên psql tương tác
docker exec -it dafl-postgres psql -U dafl -d dafl_db
```

Một số lệnh `psql` hay dùng:
- `\dt` — Liệt kê tất cả các bảng trong database.
- `SELECT "Email", "Role", "AdminRoleId" FROM "Users";` — Xem danh sách tài khoản.
- `SELECT "Code", "Name", "IsActive" FROM "AdminRoles";` — Xem danh sách vai trò quản trị.
- `\q` — Thoát khỏi `psql`.

### Cách nạp / sao lưu file SQL (`database/`)
- **Sao lưu database hiện tại ra file SQL:**
  ```powershell
  docker exec dafl-postgres pg_dump -U dafl -d dafl_db --no-owner --no-acl > database\dafl_db_backup.sql
  ```
- **Nạp file SQL đã cập nhật vào database:**
  ```powershell
  Get-Content .\database\dafl_db_updated.sql | docker exec -i dafl-postgres psql -U dafl -d dafl_db
  ```

---

## 6. Cấu trúc thư mục chính

```text
DAFL-Source/
├── database/                         # File sao lưu, SQL cập nhật & migration script
├── docker-compose.yml                # Cấu hình chạy 6 container (postgres, kafka, backend, frontend, admin, gateway)
├── README.md                         # Tài liệu hướng dẫn dự án
└── src/
    ├── Admin/                        # Mã nguồn Trang quản trị (React + Vite, :3001)
    ├── Frontend/                     # Mã nguồn Website khách hàng (React + Vite, :3000)
    ├── Shared/                       # Thành phần UI, AuthModal, API helper, Types dùng chung
    ├── Backend/                      # Backend API (.NET 8, :5000)
    │   ├── Features/                 # Xử lý nghiệp vụ theo từng module (Admin, Orders, Products, Auth...)
    │   └── Infrastructure/Data/      # AppDbContext, ExtendedSchemaSync, DbInitializer
    └── Gateway/                      # API Gateway YARP (.NET 8, :8080)
```
