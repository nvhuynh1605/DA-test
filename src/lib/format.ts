const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

/** 199000 => "199.000 ₫" */
export function formatPrice(value: number) {
  return vndFormatter.format(value);
}

/** Phần trăm giảm giá, làm tròn. Trả về 0 nếu không giảm. */
export function discountPercent(price: number, originalPrice?: number | null) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

/** "2026-12-09T03:15:00Z" => "09/12/2026, 10:15" (theo giờ máy người dùng) */
export function formatDateTime(value: string, language: string) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatDate(value: string, language: string) {
  return new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'vi-VN', { dateStyle: 'short' }).format(new Date(value));
}
