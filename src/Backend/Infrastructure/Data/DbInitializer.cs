using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace DAFL.Backend.Infrastructure.Data;

public static class DbInitializer
{
    private static readonly (string CatSlug, string Name, string Slug, string Desc, decimal Price, decimal? OrigPrice, int Stock, string Img, double Rating, int RevCount)[] SeedProductTemplates =
    {
        ("son-moi", "Son kem 3CE Velvet Lip Tint #Taupe", "son-kem-3ce-velvet-lip-tint-taupe", "Chất son kem xốp mịn như nhung, lên màu chuẩn sắc taupe trầm ấm, bền màu cả ngày mà không khô môi.", 289000m, 350000m, 95, "/images/products/lipstick-velvet.jpg", 4.9, 78),
        ("cham-soc-da", "Serum La Roche-Posay Hyalu B5 30ml", "serum-la-roche-posay-hyalu-b5-30ml", "Serum cấp ẩm sâu với Hyaluronic Acid đa tầng và Vitamin B5, phục hồi da căng bóng, mịn màng sau 4 tuần.", 689000m, 850000m, 60, "/images/products/serum-hyalu.jpg", 4.9, 88),
        ("trang-diem", "Phấn nước Clio Kill Cover Mesh Glow Cushion", "phan-nuoc-clio-kill-cover-mesh-glow-cushion", "Cushion che phủ hoàn hảo, lớp nền căng bóng chuẩn Hàn, kiềm dầu tốt và bền màu suốt 12 giờ.", 549000m, 680000m, 70, "/images/products/cushion-compact.jpg", 4.9, 71),
        ("nuoc-hoa", "Nước hoa Chanel Coco Mademoiselle EDP 50ml", "nuoc-hoa-chanel-coco-mademoiselle-edp-50ml", "Hương hoa cỏ phương Đông sang trọng với cam bergamot, hoa nhài và hoắc hương, lưu hương quyến rũ tới 8 giờ.", 899000m, 1150000m, 40, "/images/products/perfume-crystal.jpg", 4.9, 73),
        ("chong-nang", "Kem chống nắng Anessa Perfect UV Sunscreen SPF50+", "kem-chong-nang-anessa-perfect-uv-sunscreen-spf50", "Kem chống nắng chống nước và mồ hôi với công nghệ Auto Booster, càng gặp nắng càng bảo vệ mạnh, không bết dính.", 489000m, 620000m, 85, "/images/products/sunscreen-tube.jpg", 4.9, 87),
        ("cham-soc-da", "Kem dưỡng Laneige Water Bank Blue Hyaluronic Cream", "kem-duong-laneige-water-bank-blue-hyaluronic-cream", "Kem dưỡng cấp nước chuyên sâu với Blue Hyaluronic Acid, khóa ẩm 100 giờ, da căng mọng như vừa uống nước.", 590000m, 720000m, 55, "/images/products/cream-jar.jpg", 4.9, 76),
        ("trang-diem", "Bảng mắt 3CE Multi Eye Color Palette", "bang-mat-3ce-multi-eye-color-palette", "Bảng 9 màu mắt từ lì đến nhũ, hạt phấn mịn bám tốt, phối màu dễ dàng cho cả trang điểm hàng ngày và dự tiệc.", 459000m, 580000m, 55, "/images/products/eyeshadow-palette.jpg", 4.8, 44),
        ("cham-soc-toc", "Serum dưỡng tóc L'Oréal Elseve Extraordinary Oil", "serum-duong-toc-loreal-elseve-extraordinary-oil", "Dầu dưỡng tóc chiết xuất 6 loại hoa quý, thấm nhanh không bết, tóc bóng mượt và thơm dịu suốt ngày.", 219000m, 280000m, 90, "/images/products/hair-oil.jpg", 4.9, 69),
        ("son-moi", "Son bóng Peripera Ink Glasting Lip Gloss", "son-bong-peripera-ink-glasting-lip-gloss", "Son bóng căng mọng hiệu ứng gương, dưỡng ẩm sâu, màu trong trẻo tự nhiên như vừa ngậm nước.", 219000m, 280000m, 85, "/images/products/lip-oil.jpg", 4.8, 54),
        ("tay-trang-lam-sach", "Nước tẩy trang Bioderma Sensibio H2O 500ml", "nuoc-tay-trang-bioderma-sensibio-h2o-500ml", "Nước tẩy trang micellar số 1 cho da nhạy cảm, làm sạch cả lớp trang điểm chống nước mà không cần rửa lại.", 449000m, 560000m, 90, "/images/products/cleanser-pump.jpg", 4.9, 90),
        ("nuoc-hoa", "Nước hoa Lancôme La Vie Est Belle EDP 30ml", "nuoc-hoa-lancome-la-vie-est-belle-edp-30ml", "Hương hoa diên vĩ và hoa nhài hòa cùng praline ngọt ngào, mùi hương hạnh phúc và nữ tính khó quên.", 799000m, 990000m, 50, "https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format&fit=crop&w=1000&q=85", 4.8, 55),
        ("cham-soc-da", "Nước cân bằng La Roche-Posay Effaclar Toner 200ml", "nuoc-can-bang-la-roche-posay-effaclar-toner-200ml", "Toner làm sạch sâu, cân bằng độ pH và kiểm soát dầu thừa, se khít lỗ chân lông cho da dầu mụn.", 379000m, 470000m, 90, "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1000&q=85", 4.7, 48),
        ("chong-nang", "Kem chống nắng La Roche-Posay Anthelios UVMune 400", "kem-chong-nang-la-roche-posay-anthelios-uvmune-400", "Kem chống nắng phổ rộng chống tia UVA dài, kết cấu sữa mỏng nhẹ, không vệt trắng, kiềm dầu suốt 8 giờ.", 549000m, 690000m, 70, "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1000&q=85", 4.9, 79),
        ("trang-diem", "Kem nền Maybelline Fit Me Matte + Poreless", "kem-nen-maybelline-fit-me-matte-poreless", "Kem nền lì kiềm dầu, che phủ lỗ chân lông, lớp nền mỏng nhẹ tự nhiên suốt cả ngày.", 259000m, 330000m, 100, "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=85", 4.8, 79),
        ("cham-soc-co-the", "Sữa dưỡng thể CeraVe Daily Moisturizing Lotion", "sua-duong-the-cerave-daily-moisturizing-lotion", "Lotion dưỡng thể phục hồi hàng rào da với Ceramide, cấp ẩm 24 giờ, không mùi, lành tính cho da nhạy cảm.", 359000m, 450000m, 85, "/images/products/cleanser-pump.jpg", 4.8, 58),
        ("cham-soc-co-the", "Tẩy tế bào chết cơ thể Cocoon Đắk Lắk", "tay-te-bao-chet-co-the-cocoon-dak-lak", "Hũ tẩy tế bào chết từ hạt Đắk Lắk rang xay, làm sạch da chết và dưỡng sáng, da láng mịn ngay sau lần đầu dùng.", 165000m, 210000m, 100, "/images/products/cream-jar.jpg", 4.9, 74),
        ("cham-soc-toc", "Dầu gội Cocoon bồ kết và vỏ bưởi", "dau-goi-cocoon-bo-ket-va-vo-buoi", "Dầu gội thảo dược làm sạch dịu nhẹ, giảm ngứa da đầu, tóc chắc khỏe và bóng mượt tự nhiên.", 175000m, 220000m, 100, "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85", 4.9, 77),
        ("mat-na", "Mặt nạ ngủ Laneige Water Sleeping Mask", "mat-na-ngu-laneige-water-sleeping-mask", "Mặt nạ ngủ cấp nước qua đêm, sáng dậy da căng mọng rạng rỡ như vừa được ngủ đủ 8 tiếng.", 459000m, 580000m, 60, "/images/products/cream-jar.jpg", 4.9, 81),
        ("mat-na", "Mặt nạ The Ordinary AHA 30% + BHA 2% Peeling Solution", "mat-na-the-ordinary-aha-30-bha-2-peeling-solution", "Dung dịch tẩy tế bào chết hóa học làm sáng da, mờ thâm và mịn kết cấu da, dùng 1-2 lần mỗi tuần.", 289000m, 360000m, 80, "/images/products/serum-hyalu.jpg", 4.8, 54),
        ("dung-cu-lam-dep", "Cọ trang điểm Real Techniques Everyday Essentials Set", "co-trang-diem-real-techniques-everyday-essentials-set", "Bộ 4 cọ nền, má và mắt lông tổng hợp siêu mềm, tán nền mỏng đều, kèm mút trang điểm tiện lợi.", 549000m, 690000m, 55, "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=85", 4.8, 42),
        ("dung-cu-lam-dep", "Bông mút trang điểm Beauty Blender Original", "bong-mut-trang-diem-beauty-blender-original", "Mút trang điểm không latex, tán kem nền mỏng mịn không vệt, dùng ướt cho lớp nền căng bóng tự nhiên.", 349000m, 450000m, 60, "/images/products/cushion-compact.jpg", 4.9, 59),
        ("tay-trang-lam-sach", "Sữa rửa mặt CeraVe Foaming Cleanser 236ml", "sua-rua-mat-cerave-foaming-cleanser-236ml", "Sữa rửa mặt tạo bọt dịu nhẹ làm sạch dầu thừa và bụi bẩn, giữ ẩm với Ceramide, không làm khô căng da.", 329000m, 420000m, 100, "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=1000&q=85", 4.9, 83),
    };

    /// <summary>10 slug danh mục mỹ phẩm chuẩn (đợt 2). Thứ tự này khớp FE fallback cat-1..cat-10 — không đổi thứ tự.</summary>
    private static readonly string[] NewCategorySlugs =
    {
        "son-moi", "cham-soc-da", "trang-diem", "nuoc-hoa", "cham-soc-co-the",
        "cham-soc-toc", "mat-na", "dung-cu-lam-dep", "chong-nang", "tay-trang-lam-sach"
    };

    public static async Task InitializeAsync(AppDbContext context, ILogger logger)
    {
        try
        {
            logger.LogInformation("Ensuring database schema exists...");
            await context.Database.EnsureCreatedAsync();
            // DB đã tồn tại từ bản cũ (EnsureCreated không thêm bảng/cột mới) → đồng bộ schema mở rộng.
            await ExtendedSchemaSync.EnsureExtendedSchemaAsync(context, logger);

            // 2c. Dọn danh mục/sản phẩm cũ không thuộc sàn mỹ phẩm (đợt 2):
            // chạy sau khi đồng bộ schema, trước mọi bước seed danh mục/sản phẩm.
            await CleanupLegacyCatalogAsync(context, logger);

            // 1a. Super Admin duy nhất (§1.2): tài liệu quy định Role chỉ có Customer/SuperAdmin.
            // DB cũ seed Role = "Admin" → migrate về "SuperAdmin". Không có API đổi Role.
            var legacyAdmins = await context.Users.Where(u => u.Role == "Admin").ToListAsync();
            foreach (var legacyAdmin in legacyAdmins)
            {
                legacyAdmin.Role = "SuperAdmin";
                logger.LogInformation("Migrated legacy Admin role to SuperAdmin for {Email}.", legacyAdmin.Email);
            }
            if (legacyAdmins.Count > 0) await context.SaveChangesAsync();
            // Bảo vệ: nếu có hơn 1 SuperAdmin (do sửa tay), ghi cảnh báo — hệ thống vẫn chạy, admin đầu tiên giữ quyền.
            var superAdminCount = await context.Users.CountAsync(u => u.Role == "SuperAdmin");
            if (superAdminCount > 1)
                logger.LogWarning("More than one SuperAdmin account exists ({Count}). Only one SuperAdmin is expected.", superAdminCount);
            // (Không còn cảnh báo "No SuperAdmin" ở đây — khối 1c bên dưới sẽ tự tạo
            // admin@dafl.vn nếu thiếu, kể cả trên DB đã có user từ trước.)

            // 1. Seed Demo Users
            if (!await context.Users.AnyAsync())
            {
                logger.LogInformation("Seeding default demo users...");
                // Tài khoản demo shop KHÔNG đổi: demo@dafl.vn / Password123!
                var demoPasswordHash = BCrypt.Net.BCrypt.HashPassword("Password123!");
                // Tài khoản quản trị mặc định: admin@dafl.vn / Admin@123
                // (đăng nhập được bằng tên "admin" — frontend admin-only tự đổi
                // "admin" thành "admin@dafl.vn" trước khi gọi API login).
                var adminPasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123");

                var demoUser = new User
                {
                    Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                    Email = "demo@dafl.vn",
                    FullName = "Nguyễn Văn Demo",
                    PasswordHash = demoPasswordHash,
                    PhoneNumber = "0987654321",
                    Address = "Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội",
                    Role = "Customer",
                    CreatedAt = DateTime.UtcNow,
                    EmailVerified = true,
                    EmailVerifiedAt = DateTime.UtcNow
                };

                var adminUser = new User
                {
                    Id = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                    Email = "admin@dafl.vn",
                    FullName = "Quản Trị Viên DAFL",
                    PasswordHash = adminPasswordHash,
                    PhoneNumber = "0912345678",
                    Address = "Tòa nhà Keangnam, Mễ Trì, Hà Nội",
                    Role = "SuperAdmin",
                    CreatedAt = DateTime.UtcNow,
                    EmailVerified = true,
                    EmailVerifiedAt = DateTime.UtcNow
                };

                await context.Users.AddRangeAsync(demoUser, adminUser);
                await context.SaveChangesAsync();

                // Seed initial notifications for demo user
                var notifs = new List<Notification>
                {
                    new()
                    {
                        UserId = demoUser.Id,
                        Title = "Chào mừng bạn đến với DAFL Store!",
                        Message = "Tặng bạn mã ưu đãi DAFL10 giảm ngay 10% cho đơn hàng đầu tiên.",
                        Type = "Promotion",
                        IsRead = false,
                        CreatedAt = DateTime.UtcNow.AddMinutes(-30)
                    },
                    new()
                    {
                        UserId = demoUser.Id,
                        Title = "Thông báo hệ thống",
                        Message = "Hệ thống hỗ trợ đặt hàng trực tuyến và giao hàng nhanh toàn quốc.",
                        Type = "System",
                        IsRead = true,
                        CreatedAt = DateTime.UtcNow.AddHours(-2)
                    }
                };

                await context.Notifications.AddRangeAsync(notifs);
                await context.SaveChangesAsync();
            }

            // 1b. Idempotent: các user seed (demo/admin) trong DB dev cũ tạo trước khi có
            // tính năng xác thực email sẽ bị khóa ngoài ý muốn → đánh dấu đã xác thực cho chúng.
            var seedEmails = new[] { "demo@dafl.vn", "admin@dafl.vn" };
            var unverifiedSeedUsers = await context.Users
                .Where(u => seedEmails.Contains(u.Email) && !u.EmailVerified)
                .ToListAsync();
            if (unverifiedSeedUsers.Count > 0)
            {
                foreach (var seedUser in unverifiedSeedUsers)
                {
                    seedUser.EmailVerified = true;
                    seedUser.EmailVerifiedAt ??= DateTime.UtcNow;
                }
                await context.SaveChangesAsync();
                logger.LogInformation("Marked {Count} seed user(s) as email-verified.", unverifiedSeedUsers.Count);
            }

            // 1c. Đảm bảo Super Admin mặc định tồn tại (idempotent):
            // seed ở khối 1 chỉ chạy khi bảng Users trống, mà DB máy Matthew đã có
            // user nên admin@dafl.vn có thể chưa tồn tại. Khối này chỉ TẠO MỚI khi
            // thiếu — KHÔNG đụng tới tài khoản đã có, KHÔNG reset mật khẩu của tài
            // khoản đã tồn tại (kể cả khi ai đó đã đổi mật khẩu admin).
            if (!await context.Users.AnyAsync(u => u.Email == "admin@dafl.vn"))
            {
                logger.LogInformation("SuperAdmin admin@dafl.vn not found — creating default admin account...");
                var defaultAdmin = new User
                {
                    Id = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                    Email = "admin@dafl.vn",
                    FullName = "Quản Trị Viên DAFL",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                    PhoneNumber = "0912345678",
                    Address = "Tòa nhà Keangnam, Mễ Trì, Hà Nội",
                    Role = "SuperAdmin",
                    CreatedAt = DateTime.UtcNow,
                    EmailVerified = true,
                    EmailVerifiedAt = DateTime.UtcNow
                };
                await context.Users.AddAsync(defaultAdmin);
                await context.SaveChangesAsync();
                logger.LogInformation("Created default SuperAdmin admin@dafl.vn (login: admin / Admin@123).");
            }

            // 1d. Đồng bộ vai trò hệ thống ROLE_SUPERADMIN và gán cho SuperAdmin hiện có.
            await DAFL.Backend.Features.Admin.AdminRbacCatalog.EnsureSeededAsync(context, logger);

            // 2. Seed Vouchers (Idempotent: ensure FORDEV and all vouchers exist)
            var existingVouchers = await context.Vouchers.Select(v => v.Code).ToListAsync();
            var vouchersToAdd = new List<Voucher>();

            if (!existingVouchers.Contains("FORDEV"))
            {
                vouchersToAdd.Add(new Voucher
                {
                    Code = "FORDEV",
                    Description = "Voucher Test Nhà Phát Triển - Trợ giá đơn hàng chỉ còn 2.000đ để test PayOS",
                    DiscountType = "Fixed",
                    DiscountValue = 0,
                    MinOrderAmount = 0,
                    MaxDiscountAmount = null,
                    ExpiryDate = DateTime.UtcNow.AddYears(2),
                    IsActive = true,
                    MaxUsesPerUser = null // voucher seed cũ: giữ hành vi cũ, không giới hạn lượt/người
                });
            }

            if (!existingVouchers.Contains("DAFL10"))
            {
                vouchersToAdd.Add(new Voucher
                {
                    Code = "DAFL10",
                    Description = "Giảm 10% cho mọi đơn hàng (tối đa 100.000đ)",
                    DiscountType = "Percentage",
                    DiscountValue = 10,
                    MinOrderAmount = 100000,
                    MaxDiscountAmount = 100000,
                    ExpiryDate = DateTime.UtcNow.AddMonths(1),
                    IsActive = true,
                    MaxUsesPerUser = null // voucher seed cũ: giữ hành vi cũ, không giới hạn lượt/người
                });
            }

            if (!existingVouchers.Contains("DAFL20"))
            {
                vouchersToAdd.Add(new Voucher
                {
                    Code = "DAFL20",
                    Description = "Giảm trực tiếp 20.000đ cho đơn hàng tân thủ",
                    DiscountType = "Fixed",
                    DiscountValue = 20000,
                    MinOrderAmount = 100000,
                    MaxDiscountAmount = 20000,
                    ExpiryDate = DateTime.UtcNow.AddMonths(1),
                    IsActive = true,
                    MaxUsesPerUser = null // voucher seed cũ: giữ hành vi cũ, không giới hạn lượt/người
                });
            }

            if (!existingVouchers.Contains("FREESHIP"))
            {
                vouchersToAdd.Add(new Voucher
                {
                    Code = "FREESHIP",
                    Description = "Miễn phí vận chuyển 30.000đ cho đơn từ 200.000đ",
                    DiscountType = "Fixed",
                    DiscountValue = 30000,
                    MinOrderAmount = 200000,
                    MaxDiscountAmount = 30000,
                    ExpiryDate = DateTime.UtcNow.AddMonths(1),
                    IsActive = true,
                    MaxUsesPerUser = null // voucher seed cũ: giữ hành vi cũ, không giới hạn lượt/người
                });
            }

            if (!existingVouchers.Contains("VIP50K"))
            {
                vouchersToAdd.Add(new Voucher
                {
                    Code = "VIP50K",
                    Description = "Giảm trực tiếp 50.000đ cho đơn hàng từ 500.000đ",
                    DiscountType = "Fixed",
                    DiscountValue = 50000,
                    MinOrderAmount = 500000,
                    MaxDiscountAmount = 50000,
                    ExpiryDate = DateTime.UtcNow.AddMonths(1),
                    IsActive = true,
                    MaxUsesPerUser = null // voucher seed cũ: giữ hành vi cũ, không giới hạn lượt/người
                });
            }

            if (vouchersToAdd.Count > 0)
            {
                await context.Vouchers.AddRangeAsync(vouchersToAdd);
                await context.SaveChangesAsync();
                logger.LogInformation("Added {Count} vouchers into database (including FORDEV).", vouchersToAdd.Count);
            }

            // 3. Seed 10 danh mục mỹ phẩm (theo đúng thứ tự FE fallback cat-1..cat-10).
            // Idempotent theo slug: chỉ thêm danh mục còn thiếu, không ghi đè danh mục đã có.
            {
                logger.LogInformation("Seeding 10 cosmetics categories...");

                var defaultCategories = new List<Category>
                {
                    new() { Name = "Son môi", Slug = "son-moi", Description = "Son kem, son thỏi, son bóng và son dưỡng chính hãng", IconUrl = "/images/products/lipstick-velvet.jpg", SortOrder = 1 },
                    new() { Name = "Chăm sóc da", Slug = "cham-soc-da", Description = "Serum, kem dưỡng, toner và tinh chất phục hồi da", IconUrl = "/images/products/serum-hyalu.jpg", SortOrder = 2 },
                    new() { Name = "Trang điểm", Slug = "trang-diem", Description = "Cushion, kem nền, phấn phủ, mascara và bảng mắt", IconUrl = "/images/products/cushion-compact.jpg", SortOrder = 3 },
                    new() { Name = "Nước hoa", Slug = "nuoc-hoa", Description = "Nước hoa chính hãng cho nữ và nam, lưu hương lâu", IconUrl = "/images/products/perfume-crystal.jpg", SortOrder = 4 },
                    new() { Name = "Chăm sóc cơ thể", Slug = "cham-soc-co-the", Description = "Sữa dưỡng thể, sữa tắm và tẩy tế bào chết toàn thân", IconUrl = "/images/products/cleanser-pump.jpg", SortOrder = 5 },
                    new() { Name = "Chăm sóc tóc", Slug = "cham-soc-toc", Description = "Dầu gội, dầu xả, serum và xịt dưỡng tóc phục hồi", IconUrl = "/images/products/hair-oil.jpg", SortOrder = 6 },
                    new() { Name = "Mặt nạ", Slug = "mat-na", Description = "Mặt nạ giấy, mặt nạ đất sét và mặt nạ ngủ cấp ẩm", IconUrl = "/images/products/cream-jar.jpg", SortOrder = 7 },
                    new() { Name = "Dụng cụ làm đẹp", Slug = "dung-cu-lam-dep", Description = "Máy rửa mặt, cọ, mút trang điểm và gương LED", IconUrl = "/images/products/eyeshadow-palette.jpg", SortOrder = 8 },
                    new() { Name = "Chống nắng", Slug = "chong-nang", Description = "Kem và xịt chống nắng SPF50+ phổ rộng, kiềm dầu", IconUrl = "/images/products/sunscreen-tube.jpg", SortOrder = 9 },
                    new() { Name = "Tẩy trang & Làm sạch", Slug = "tay-trang-lam-sach", Description = "Nước tẩy trang, dầu tẩy trang và sữa rửa mặt dịu nhẹ", IconUrl = "/images/products/cleanser-pump.jpg", SortOrder = 10 },
                };

                var existingCategorySlugs = (await context.Categories.Select(c => c.Slug).ToListAsync()).ToHashSet();
                var categoriesToAdd = defaultCategories.Where(c => !existingCategorySlugs.Contains(c.Slug)).ToList();
                if (categoriesToAdd.Count > 0)
                {
                    await context.Categories.AddRangeAsync(categoriesToAdd);
                    await context.SaveChangesAsync();
                    logger.LogInformation("Added {Count} cosmetics categories.", categoriesToAdd.Count);
                }
            }

            // 4. Đảm bảo bộ 22 sản phẩm mỹ phẩm tinh gọn (không lặp mẫu) + ẩn/dọn sản phẩm seed dư thừa trước đây.
            {
                var dbCategories = await context.Categories.ToListAsync();
                var catMap = dbCategories.ToDictionary(c => c.Slug, c => c.Id);
                var existingSlugs = (await context.Products.Select(p => p.Slug).ToListAsync()).ToHashSet();
                var curatedSlugs = SeedProductTemplates.Select(t => t.Slug).ToHashSet();

                var newProducts = new List<Product>();
                var now = DateTime.UtcNow;
                for (var idx = 0; idx < SeedProductTemplates.Length; idx++)
                {
                    var t = SeedProductTemplates[idx];
                    if (existingSlugs.Contains(t.Slug)) continue;
                    if (!catMap.TryGetValue(t.CatSlug, out var categoryId)) continue;

                    newProducts.Add(new Product
                    {
                        CategoryId = categoryId,
                        Name = t.Name,
                        Slug = t.Slug,
                        Description = t.Desc,
                        Price = t.Price,
                        OriginalPrice = t.OrigPrice,
                        Stock = t.Stock,
                        ReservedStock = 0,
                        ImageUrl = t.Img,
                        Rating = t.Rating,
                        ReviewCount = t.RevCount,
                        CreatedAt = now.AddMinutes(-idx)
                    });
                }

                if (newProducts.Count > 0)
                {
                    await context.Products.AddRangeAsync(newProducts);
                    await context.SaveChangesAsync();
                    logger.LogInformation("Seeded {Count} curated cosmetics product(s).", newProducts.Count);
                }

                // Dọn/ẩn các sản phẩm seed trùng lặp cũ (chỉ tác động sản phẩm thuộc 10 danh mục seed, giữ an toàn đơn hàng cũ).
                var excessProducts = await context.Products
                    .Include(p => p.Category)
                    .Where(p => p.Category != null && NewCategorySlugs.Contains(p.Category.Slug) && !curatedSlugs.Contains(p.Slug))
                    .ToListAsync();

                if (excessProducts.Count > 0)
                {
                    var excessIds = excessProducts.Select(p => p.Id).ToList();
                    var referenced = (await context.OrderItems
                        .Where(oi => excessIds.Contains(oi.ProductId))
                        .Select(oi => oi.ProductId)
                        .ToListAsync()).ToHashSet();

                    foreach (var p in excessProducts)
                    {
                        if (referenced.Contains(p.Id))
                        {
                            p.IsActive = false;
                            p.Stock = 0;
                        }
                        else
                        {
                            context.Products.Remove(p);
                        }
                    }
                    await context.SaveChangesAsync();
                    logger.LogInformation("Pruned {Count} excess duplicate seeded product(s).", excessProducts.Count);
                }
            }

            // 4b. Seed sample reviews if needed
            if (!await context.Evaluations.AnyAsync())
            {
                var curatedTop = await context.Products.Where(p => p.IsActive).OrderByDescending(p => p.CreatedAt).Take(4).ToListAsync();
                if (curatedTop.Count >= 4)
                {
                    var sampleReviews = new List<Evaluation>
                    {
                        new() { ProductId = curatedTop[0].Id, UserName = "Trần Hoàng Nam", Rating = 5, Comment = "Chất sản phẩm mịn đẹp, màu chuẩn và đóng gói rất cẩn thận!", CreatedAt = DateTime.UtcNow.AddDays(-3) },
                        new() { ProductId = curatedTop[1].Id, UserName = "Lê Thị Thảo", Rating = 5, Comment = "Thấm nhanh, dịu nhẹ cho da, rất đáng tiền.", CreatedAt = DateTime.UtcNow.AddDays(-1) },
                        new() { ProductId = curatedTop[2].Id, UserName = "Phạm Quang Minh", Rating = 5, Comment = "Thiết kế đẹp, giao hàng đúng hẹn và hỗ trợ nhiệt tình!", CreatedAt = DateTime.UtcNow.AddDays(-5) },
                        new() { ProductId = curatedTop[3].Id, UserName = "Nguyễn Hải Đăng", Rating = 5, Comment = "Mùi hương tinh tế, lưu hương lâu. Sẽ ủng hộ DAFL dài dài!", CreatedAt = DateTime.UtcNow.AddDays(-2) }
                    };
                    await context.Evaluations.AddRangeAsync(sampleReviews);
                    await context.SaveChangesAsync();
                }
            }

            // 5. Đồng bộ ảnh đại diện + thư viện ảnh cho sản phẩm
            await SyncProductImagesAsync(context, logger);

            logger.LogInformation("Database seeding completed successfully with Categories, Products, Vouchers, and Evaluations.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "An error occurred while seeding the database: {Message}", ex.Message);
        }
    }
    /// <summary>
    /// Dọn danh mục/sản phẩm cũ không thuộc 10 danh mục mỹ phẩm mới (đợt 2).
    /// Chạy sau ExtendedSchemaSync, trước mọi bước seed danh mục/sản phẩm.
    /// - Sản phẩm thuộc danh mục cũ mà KHÔNG có OrderItem nào tham chiếu (tra qua
    ///   DbSet OrderItems, khóa OrderItem.ProductId) thì xóa hẳn.
    /// - Sản phẩm ĐÃ có OrderItem tham chiếu thì chỉ ẩn khỏi shop (Stock = 0 và
    ///   IsActive = false — cả hai thuộc tính đều có trên entity Product) để giữ
    ///   nguyên lịch sử đơn hàng, đánh giá và voucher/giỏ hàng liên quan.
    /// - Danh mục cũ chỉ bị xóa khi không còn sản phẩm nào thuộc nó.
    /// Không động vào user, đơn hàng, voucher, giỏ hàng hay đánh giá của sản phẩm còn tham chiếu.
    /// </summary>
    private static async Task CleanupLegacyCatalogAsync(AppDbContext context, ILogger logger)
    {
        var legacyCategories = await context.Categories
            .Where(c => !NewCategorySlugs.Contains(c.Slug))
            .ToListAsync();
        if (legacyCategories.Count == 0)
        {
            logger.LogInformation("No legacy categories found. Catalog is already cosmetics-only.");
            return;
        }

        logger.LogInformation("Found {Count} legacy categories to clean up.", legacyCategories.Count);
        var deletedProducts = 0;
        var hiddenProducts = 0;
        var deletedCategories = 0;

        foreach (var legacyCategory in legacyCategories)
        {
            var products = await context.Products
                .Where(p => p.CategoryId == legacyCategory.Id)
                .ToListAsync();

            if (products.Count > 0)
            {
                var productIds = products.Select(p => p.Id).ToList();
                var referencedProductIds = (await context.OrderItems
                    .Where(oi => productIds.Contains(oi.ProductId))
                    .Select(oi => oi.ProductId)
                    .ToListAsync()).ToHashSet();

                foreach (var product in products)
                {
                    if (referencedProductIds.Contains(product.Id))
                    {
                        // Còn đơn hàng tham chiếu: chỉ ẩn khỏi shop, giữ nguyên lịch sử đơn.
                        product.Stock = 0;
                        product.IsActive = false;
                        hiddenProducts++;
                        logger.LogInformation(
                            "Hid legacy product {Slug} (category {CategorySlug}): still referenced by order items.",
                            product.Slug, legacyCategory.Slug);
                    }
                    else
                    {
                        context.Products.Remove(product);
                        deletedProducts++;
                    }
                }
                await context.SaveChangesAsync();
            }

            // Chỉ xóa danh mục khi không còn sản phẩm nào thuộc nó.
            var remainingCount = await context.Products.CountAsync(p => p.CategoryId == legacyCategory.Id);
            if (remainingCount == 0)
            {
                context.Categories.Remove(legacyCategory);
                await context.SaveChangesAsync();
                deletedCategories++;
                logger.LogInformation("Deleted legacy category {Slug}.", legacyCategory.Slug);
            }
            else
            {
                logger.LogWarning(
                    "Kept legacy category {Slug}: {Count} product(s) still referenced by orders remain hidden in it.",
                    legacyCategory.Slug, remainingCount);
            }
        }

        logger.LogInformation(
            "Legacy catalog cleanup done: {DeletedProducts} product(s) deleted, {HiddenProducts} product(s) hidden, {DeletedCategories} categor(ies) deleted.",
            deletedProducts, hiddenProducts, deletedCategories);
    }

    private const int MaxGalleryImages = 4;

    /// <summary>
    /// Thư viện ảnh theo slug: ảnh chính đứng đầu, tiếp theo là ảnh của các sản phẩm cùng danh mục (xoay vòng, không trùng).
    /// </summary>
    public static Dictionary<string, List<string>> BuildSeedGalleries()
    {
        var galleries = new Dictionary<string, List<string>>();
        foreach (var group in SeedProductTemplates.GroupBy(t => t.CatSlug))
        {
            var items = group.ToList();
            for (var i = 0; i < items.Count; i++)
            {
                var images = new List<string> { items[i].Img };
                for (var step = 1; step < items.Count && images.Count < MaxGalleryImages; step++)
                {
                    var candidate = items[(i + step) % items.Count].Img;
                    if (!images.Contains(candidate)) images.Add(candidate);
                }
                galleries[items[i].Slug] = images;
            }
        }
        return galleries;
    }

    /// <summary>
    /// Đồng bộ ImageUrl và ImagesJson của các sản phẩm seed theo dữ liệu mẫu hiện hành.
    /// Seed ban đầu chỉ thêm sản phẩm mới nên DB cũ vẫn giữ URL ảnh đã chết (404); bước này sửa lại và idempotent.
    /// </summary>
    public static async Task SyncProductImagesAsync(AppDbContext context, ILogger logger)
    {
        var templates = SeedProductTemplates.ToDictionary(t => t.Slug);
        var galleries = BuildSeedGalleries();

        var fixedMain = 0;
        var updatedGalleries = 0;
        foreach (var product in await context.Products.ToListAsync())
        {
            if (!templates.TryGetValue(product.Slug, out var template)) continue;

            if (product.ImageUrl != template.Img)
            {
                product.ImageUrl = template.Img;
                fixedMain++;
            }

            var galleryJson = JsonSerializer.Serialize(galleries[product.Slug]);
            if (product.ImagesJson != galleryJson)
            {
                product.ImagesJson = galleryJson;
                updatedGalleries++;
            }
        }

        if (fixedMain > 0 || updatedGalleries > 0)
        {
            await context.SaveChangesAsync();
            logger.LogInformation("Synced product images: {Fixed} main image(s) repaired, {Galleries} gallery(ies) updated.", fixedMain, updatedGalleries);
        }
    }
}
