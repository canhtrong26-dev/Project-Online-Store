//thêm 1 biến thể vào giỏ hàng (localStorage) - dùng chung cho trang chủ và trang chi tiết
//cùng variant_id thì cộng dồn số lượng, khác size / màu thì thành dòng riêng
export const themVaoGio = (product: any, bienThe: any, soLuong: number) => {
  const cart = JSON.parse(localStorage.getItem("cart") || "[]");

  //giá bán thực tế: có giảm giá hợp lệ thì lấy giá giảm, không thì giá gốc
  const giaGoc = Number(product.price);
  const giaGiam = Number(product.sale_price);
  const giaBan = giaGiam > 0 && giaGiam < giaGoc ? giaGiam : giaGoc;

  const existing = cart.find((item: any) => item.variant_id === bienThe.id);
  if (existing) {
    existing.quantity += soLuong;
  } else {
    cart.push({
      id: product.id, //id sản phẩm (trang thanh toán đang dùng)
      variant_id: bienThe.id,
      color: bienThe.color,
      size: bienThe.size,
      name: product.name,
      price: giaBan,
      image_url: product.ProductImages?.[0]?.url || product.image_url, //ảnh chính
      quantity: soLuong,
    });
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cart-updated")); //báo Header đếm lại số trên icon giỏ hàng
};
