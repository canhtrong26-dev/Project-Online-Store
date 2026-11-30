"use client";

import { useEffect, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import { useTranslations } from "next-intl";
import { BsArrowLeft } from "react-icons/bs";

function ProductDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const t = useTranslations("product");
  const tMsg = useTranslations("msg");
  const [product, setProduct] = useState<any>(null);
  const [mauDaChon, setMauDaChon] = useState(""); //màu khách đang chọn
  const [sizeDaChon, setSizeDaChon] = useState(""); //size khách đang chọn

  //gọi api lấy chi tiết 1 sản phẩm id
  useEffect(() => {
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/products/${id}`,
    )
      .then((res) => res.json())
      .then((data) => {
        setProduct(data);
        setMauDaChon(data.ProductVariants?.[0]?.color || ""); //chọn sẵn màu của biến thể đầu tiên
      });
  }, [id]);

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const existing = cart.find((item: any) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        quantity: 1,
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

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-10">
      <button
        onClick={() => router.back()}
        className="mb-8 inline-flex items-center gap-2 text-sm text-fg-2 hover:text-fg transition-colors"
      >
        <BsArrowLeft size={16} /> {t("back")}
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 md:items-center">
        <div
          className="aspect-[4/5] overflow-hidden"
          style={{ backgroundColor: `var(--swatch-${(product.id % 5) + 1})` }}
        >
          <Image
            src={product.image_url}
            alt={product.name}
            width={800}
            height={1000}
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h1 className="font-serif text-4xl font-normal tracking-tight leading-tight mb-4">
            {product.name}
          </h1>
          <p className="font-mono text-lg text-fg tabular-nums mb-6">
            {Number(product.price).toLocaleString()}đ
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
                onClick={() => setSizeDaChon(v.size)}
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
          <p className="text-fg-2 leading-relaxed mb-8 max-w-prose">
            {product.description}
          </p>
          {/* tồn kho của size đang chọn */}
          {bienTheDaChon && (
            <p className="text-sm text-positive -mt-3 mb-6">
              {t("inStock", { count: bienTheDaChon.stock })}
            </p>
          )}
          {hetHang && (
            <p className="text-sm text-negative -mt-3 mb-6">
              {t("outOfStock")}
            </p>
          )}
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
