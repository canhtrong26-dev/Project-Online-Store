-- =====================================================================
-- GIAI ĐOẠN 2: giỏ hàng + đặt hàng theo biến thể
-- Chạy trên DB production (TiDB) TRƯỚC khi merge upgrade -> main
-- Nhớ dòng USE ở đầu; bôi đen tất cả rồi mới bấm Run
-- =====================================================================
USE online_store;

-- ---------- 1. Chi tiết đơn hàng lưu biến thể khách mua (2.2) ----------
-- variant_id: tham khảo, KHÔNG khoá ngoại (xoá biến thể không được ảnh hưởng đơn cũ)
-- color, size: chụp lại lúc mua, sửa / xoá biến thể sau này đơn vẫn đúng
ALTER TABLE order_items ADD COLUMN variant_id INT NULL AFTER product_id;
ALTER TABLE order_items ADD COLUMN color VARCHAR(50) NULL AFTER variant_id;
ALTER TABLE order_items ADD COLUMN size VARCHAR(20) NULL AFTER color;

-- ---------- Kiểm tra ----------
SHOW COLUMNS FROM order_items;
