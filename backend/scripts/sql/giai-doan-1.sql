-- =====================================================================
-- GIAI ĐOẠN 1: biến thể + nhiều ảnh + tên/mô tả EN + giá giảm + xoá mềm
-- Chạy trên DB production (TiDB) TRƯỚC khi merge upgrade -> main
-- Chạy lần lượt từng khối, khối nào lỗi "Duplicate column" = đã chạy rồi, bỏ qua
-- =====================================================================

-- ---------- 1. Thêm cột mới cho bảng có sẵn ----------
ALTER TABLE products ADD COLUMN name_en VARCHAR(255) NULL;
ALTER TABLE products ADD COLUMN description_en TEXT NULL;
ALTER TABLE products ADD COLUMN sale_price DECIMAL(10,2) NULL;
ALTER TABLE products ADD COLUMN deletedAt DATETIME NULL;   -- xoá mềm (paranoid)

ALTER TABLE categories ADD COLUMN name_en VARCHAR(255) NULL;

-- ---------- 2. Tạo 2 bảng mới ----------
CREATE TABLE IF NOT EXISTS product_variants (
  id INT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  color VARCHAR(50) NOT NULL DEFAULT 'Mặc định',
  color_hex VARCHAR(7) NULL,
  size VARCHAR(20) NOT NULL DEFAULT 'Free size',
  stock INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY product_variants_product_id_color_size (product_id, color, size),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS product_images (
  id INT NOT NULL AUTO_INCREMENT,
  product_id INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  CONSTRAINT fk_images_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ---------- 3. Chuyển dữ liệu cũ sang bảng mới ----------
-- mỗi sản phẩm cũ -> 1 biến thể "Mặc định / Free size" giữ nguyên tồn kho
INSERT INTO product_variants (product_id, color, size, stock)
SELECT p.id, 'Mặc định', 'Free size', p.stock
FROM products p
WHERE NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id);

-- mỗi sản phẩm cũ có ảnh -> 1 dòng ảnh chính (sort_order = 0)
INSERT INTO product_images (product_id, url, sort_order)
SELECT p.id, p.image_url, 0
FROM products p
WHERE p.image_url IS NOT NULL AND p.image_url <> ''
  AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id);

-- ---------- 4. Kiểm tra: 3 con số phải bằng nhau (nếu sản phẩm nào cũng có ảnh) ----------
SELECT
  (SELECT COUNT(*) FROM products)         AS so_san_pham,
  (SELECT COUNT(*) FROM product_variants) AS so_bien_the,
  (SELECT COUNT(*) FROM product_images)   AS so_anh;
