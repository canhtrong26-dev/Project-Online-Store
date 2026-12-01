//hiện giá bán: có giảm giá hợp lệ thì hiện giá giảm (đỏ) + giá gốc gạch ngang + nhãn -x%

type Props = {
  price: number | string;
  salePrice?: number | string | null;
  lon?: boolean; //true = chữ to (trang chi tiết), false = chữ nhỏ (danh sách)
};

export default function GiaBan({ price, salePrice, lon = false }: Props) {
  const giaGoc = Number(price);
  const giaGiam = Number(salePrice);
  const coGiamGia = salePrice != null && giaGiam > 0 && giaGiam < giaGoc;
  const phanTramGiam = coGiamGia ? Math.round((1 - giaGiam / giaGoc) * 100) : 0;
  const coChu = lon ? "text-lg" : "text-sm";

  if (!coGiamGia) {
    return <span className={`font-mono tabular-nums text-fg ${coChu}`}>{giaGoc.toLocaleString()}đ</span>;
  }

  return (
    <span className="inline-flex flex-wrap items-baseline gap-2">
      <span className={`font-mono tabular-nums text-negative ${coChu}`}>{giaGiam.toLocaleString()}đ</span>
      <span className="font-mono tabular-nums text-xs text-fg-3 line-through">{giaGoc.toLocaleString()}đ</span>
      <span className="text-xs px-1.5 py-0.5 bg-negative text-white">-{phanTramGiam}%</span>
    </span>
  );
}