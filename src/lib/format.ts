const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

/** 199000 => "199.000 ₫" */
export function formatPrice(value: number) {
  return vndFormatter.format(value);
}

/** Phần trăm giảm giá, làm tròn. Trả về 0 nếu không giảm. */
export function discountPercent(price: number, originalPrice?: number) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}
