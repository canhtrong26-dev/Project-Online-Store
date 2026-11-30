const { z } = require("zod");

// luật cho 1 biến thể (1 màu + 1 size)
const variantSchema = z.object({
  color: z.string().trim().min(1, "Vui lòng nhập màu").max(50, "Màu tối đa 50 ký tự"),
  color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Mã màu phải có dạng #RRGGBB").nullable().optional(),
  size: z.string().trim().min(1, "Vui lòng nhập size").max(20, "Size tối đa 20 ký tự"),
  stock: z.number().int("Tồn kho phải là số nguyên").min(0, "Tồn kho không được âm"),
});

// luật cho dữ liệu tạo / sửa sản phẩm
const productSchema = z
  .object({
    name: z.string().trim().min(2, "Tên tối thiểu 2 ký tự").max(255, "Tên tối đa 255 ký tự"),
    name_en: z.string().trim().max(255, "Tên tiếng Anh tối đa 255 ký tự").nullable().optional(),
    description: z.string().trim().nullable().optional(),
    description_en: z.string().trim().nullable().optional(),
    price: z.number().int("Giá phải là số nguyên").positive("Giá phải lớn hơn 0").max(1000000000, "Giá tối đa 1 tỷ"),
    sale_price: z.number().int("Giá giảm phải là số nguyên").positive("Giá giảm phải lớn hơn 0").nullable().optional(),
    category_id: z.number().int().positive("Vui lòng chọn danh mục"),
    images: z
      .array(z.url({ protocol: /^https$/, error: "Ảnh phải là link https" }))
      .min(1, "Cần ít nhất 1 ảnh")
      .max(10, "Tối đa 10 ảnh"),
    variants: z.array(variantSchema).min(1, "Cần ít nhất 1 biến thể").max(50, "Tối đa 50 biến thể"),
  })
  // luật so sánh 2 ô: giá giảm phải nhỏ hơn giá gốc
  .refine((d) => d.sale_price == null || d.sale_price < d.price, {
    message: "Giá giảm phải nhỏ hơn giá gốc",
    path: ["sale_price"],
  })
  // luật cho cả danh sách: không trùng màu + size (không phân biệt hoa thường)
  .refine(
    (d) => new Set(d.variants.map((v) => `${v.color}|${v.size}`.toLowerCase())).size === d.variants.length,
    { message: "Có biến thể bị trùng màu + size", path: ["variants"] },
  );

module.exports = { productSchema };