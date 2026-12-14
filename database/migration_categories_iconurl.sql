-- Migration cập nhật IconUrl danh mục mỹ phẩm từ emoji sang đường dẫn ảnh studio hợp lệ
-- Chạy an toàn nhiều lần (idempotent): chỉ cập nhật các dòng chưa phải đường dẫn ảnh (/ hoặc http).

UPDATE "Categories"
SET "IconUrl" = CASE "Slug"
  WHEN 'son-moi' THEN '/images/products/lipstick-velvet.jpg'
  WHEN 'cham-soc-da' THEN '/images/products/serum-hyalu.jpg'
  WHEN 'trang-diem' THEN '/images/products/cushion-compact.jpg'
  WHEN 'nuoc-hoa' THEN '/images/products/perfume-crystal.jpg'
  WHEN 'cham-soc-co-the' THEN '/images/products/cleanser-pump.jpg'
  WHEN 'cham-soc-toc' THEN '/images/products/hair-oil.jpg'
  WHEN 'mat-na' THEN '/images/products/cream-jar.jpg'
  WHEN 'dung-cu-lam-dep' THEN '/images/products/eyeshadow-palette.jpg'
  WHEN 'chong-nang' THEN '/images/products/sunscreen-tube.jpg'
  WHEN 'tay-trang-lam-sach' THEN '/images/products/cleanser-pump.jpg'
  ELSE "IconUrl"
END
WHERE "IconUrl" IS NULL OR ("IconUrl" NOT LIKE '/%' AND "IconUrl" NOT LIKE 'http%');
