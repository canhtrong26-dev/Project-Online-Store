"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import { useTranslations } from "next-intl";
import { BsArrowLeft } from "react-icons/bs";
import GiaBan from "@/components/GiaBan";

function ProductDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams(); //đọc phần ?color=...&size=... trên URL
  const t = useTranslations("product");
  const tMsg = useTranslations("msg");
  const [product, setProduct] = useState<any>(null);
  const [mauDaChon, setMauDaChon] = useState(""); //màu khách đang chọn
  const [sizeDaChon, setSizeDaChon] = useState(""); //size khách đang chọn
  const [soLuong, setSoLuong] = useState(1); //số lượng muốn mua, từ 1 đến tồn kho
  const [anhDangXem, setAnhDangXem] = useState(0); //vị trí ảnh đang hiện to (0 = ảnh chính)

  //gọi api lấy chi tiết 1 sản phẩm id
  useEffect(() => {
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/products/${id}`,
    )
      .then((res) => res.json())
      .then((data) => {
        setProduct(data);
        const bienThe: any[] = data.ProductVariants || [];
        //F5 vẫn giữ lựa chọn: URL có màu / size hợp lệ thì chọn lại, không thì chọn màu đầu tiên
        const mauTrenUrl = searchParams.get("color");
        const sizeTrenUrl = searchParams.get("size");
        const coMau = bienThe.some((v) => v.color === mauTrenUrl);
        const coSize = bienThe.some(
          (v) =>
            v.color === mauTrenUrl && v.size === sizeTrenUrl && v.stock > 0,
        );
        setMauDaChon(coMau ? mauTrenUrl! : bienThe[0]?.color || "");
        if (coSize) setSizeDaChon(sizeTrenUrl!);
      });
  }, [id]);

  //ghi màu + size đang chọn lên URL (vd ?color=Trắng&size=M) để F5 không bị mất
  const capNhatUrl = (mau: string, size: string) => {
    const q = new URLSearchParams();
    if (mau) q.set("color", mau);
    if (size) q.set("size", size);
    router.replace(`?${q.toString()}`, { scroll: false });
  };

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existing = cart.find((item: any) => item.id === product.id);
    if (existing) {
      existing.quantity += soLuong;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        quantity: soLuong,
      });
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    window.dispatchEvent(new Event("cart-updated")); //gọi lại hàm demLaiGio
    toast.success(tMsg("addedToCart", { name: product.name }));
  };

  if (!product)
    return (
      <p className="max-w-6xl mx-auto px-4 md:px-6 py-10 text-fg-3">
        {t("loading")}
      </p>
    );

  //danh sách màu không trùng, vd 3 biến thể Đen-M, Đen-L, Trắng-M → ['Đen', 'Trắng']
  const bienThe: any[] = product.ProductVariants || [];
  const dsMau = [...new Set(bienThe.map((v) => v.color))];

  //các biến thể của màu đang chọn, vd chọn Vàng → [{Vàng, S, 4}, {Vàng, L, 0}]
  const dsSize = bienThe.filter((v) => v.color === mauDaChon);

  //biến thể đúng màu + size khách chọn; chưa chọn size thì là undefined
  const bienTheDaChon = dsSize.find((v) => v.size === sizeDaChon);
  //màu này hết sạch hàng (mọi size đều tồn kho 0)
  const hetHang = dsSize.length > 0 && dsSize.every((v) => v.stock === 0);

  //danh sách link ảnh theo thứ tự admin xếp; sản phẩm cũ chưa có thì dùng image_url
  const dsAnh: string[] = product.ProductImages?.length
    ? product.ProductImages.map((anh: any) => anh.url)
    : [product.image_url];

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-10">
      <button
        onClick={() => router.back()}
        className="mb-8 inline-flex items-center gap-2 text-sm text-fg-2 hover:text-fg transition-colors"
      >
        <BsArrowLeft size={16} /> {t("back")}
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 md:items-center">
        <div className="w-full max-w-sm mx-auto md:mx-0">
          <div
            className="aspect-[4/5] overflow-hidden"
            style={{ backgroundColor: `var(--swatch-${(product.id % 5) + 1})` }}
          >
            <Image
              src={dsAnh[anhDangXem]}
              alt={product.name}
              width={800}
              height={1000}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
          {/* hàng ảnh nhỏ, chỉ hiện khi có từ 2 ảnh */}
          {dsAnh.length > 1 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {dsAnh.map((url, viTri) => (
                <button
                  key={url}
                  type="button"
                  aria-label={`Xem ảnh ${viTri + 1}`}
                  onClick={() => setAnhDangXem(viTri)}
                  className={`w-full aspect-[4/5] overflow-hidden border-2 transition-colors ${
                    viTri === anhDangXem
                      ? "border-fg"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={url}
                    alt=""
                    width={96}
                    height={120}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <h1 className="font-serif text-4xl font-normal tracking-tight leading-tight mb-4">
            {product.name}
          </h1>
          <p className="font-mono text-lg text-fg tabular-nums mb-6">
            <GiaBan price={product.price} salePrice={product.sale_price} lon />
          </p>
          {/* chọn màu */}
          <p className="text-sm text-fg-2 mb-2">
            {t("color")}: <span className="text-fg">{mauDaChon}</span>
          </p>
          <div className="flex flex-wrap gap-2 mb-6">
            {dsMau.map((mau) => (
              <button
                key={mau}
                type="button"
                onClick={() => {
                  setMauDaChon(mau);
                  setSizeDaChon(""); //đổi màu thì phải chọn lại size
                  setSoLuong(1);
                  capNhatUrl(mau, "");
                }}
                className={`px-4 py-2 text-sm border transition-colors ${
                  mau === mauDaChon
                    ? "border-fg text-fg"
                    : "border-line text-fg-2 hover:border-fg-3"
                }`}
              >
                {mau}
              </button>
            ))}
          </div>
          {/* chọn size của màu đang chọn */}
          <p className="text-sm text-fg-2 mb-2">
            {t("size")}: <span className="text-fg">{sizeDaChon || "—"}</span>
          </p>
          <div className="flex flex-wrap gap-2 mb-6">
            {dsSize.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  setSizeDaChon(v.size);
                  setSoLuong(1); //đổi size thì số lượng về 1
                  capNhatUrl(mauDaChon, v.size);
                }}
                disabled={v.stock === 0}
                className={`px-4 py-2 text-sm border transition-colors disabled:opacity-40 disabled:line-through disabled:cursor-not-allowed ${
                  v.size === sizeDaChon
                    ? "border-fg text-fg"
                    : "border-line text-fg-2 hover:border-fg-3"
                }`}
              >
                {v.size}
              </button>
            ))}
          </div>
          {/* số lượng (− / +) và tồn kho của size đang chọn */}
          {bienTheDaChon && (
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <span className="text-sm text-fg-2">{t("quantity")}:</span>
              <div className="inline-flex items-center border border-line">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => setSoLuong(soLuong - 1)}
                  disabled={soLuong <= 1}
                  className="w-10 h-10 text-lg text-fg disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  −
                </button>
                <span className="w-10 text-center font-mono tabular-nums">
                  {soLuong}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => setSoLuong(soLuong + 1)}
                  disabled={soLuong >= bienTheDaChon.stock}
                  className="w-10 h-10 text-lg text-fg disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
              <span className="text-sm text-positive">
                {t("inStock", { count: bienTheDaChon.stock })}
              </span>
            </div>
          )}
          {hetHang && (
            <p className="text-sm text-negative -mt-3 mb-6">
              {t("outOfStock")}
            </p>
          )}
          <p className="text-fg-2 leading-relaxed mb-8 max-w-prose">
            {product.description}
          </p>
          <button
            onClick={addToCart}
            className="btn-primary w-full md:w-auto md:px-10"
            disabled={!bienTheDaChon}
          >
            {bienTheDaChon ? t("addToCart") : t("chooseSize")}
          </button>
        </div>
      </div>
    </main>
  );
}

export default function ProductDetail() {
  return (
    <Suspense
      fallback={
        <p className="max-w-6xl mx-auto px-4 md:px-6 py-10 text-fg-3">...</p>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
