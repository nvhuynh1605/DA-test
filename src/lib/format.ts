const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

/** 199000 => "199.000 ₫" */
/** Bỏ dấu + chữ thường để tìm "ao thun" ra "Áo thun", "ben thanh" ra "Bến Thành" (giống backend) */
export function foldVietnamese(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
}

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

/** "5 phút trước", "hôm qua"... — quá 7 ngày thì hiện ngày giờ */
export function formatRelativeTime(value: string, language: string, now = Date.now()) {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(language === 'en' ? 'en' : 'vi', { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86_400) return rtf.format(Math.round(seconds / 86_400), 'day');
  return formatDateTime(value, language);
}

/** Giá flash sale — cùng cách tính với backend: giảm % rồi làm tròn xuống bội số 1.000đ */
export function flashSalePrice(price: number, percent: number) {
  const discounted = Math.floor((price * (100 - percent)) / 100);
  const rounded = Math.floor(discounted / 1000) * 1000;
  return rounded > 0 ? rounded : Math.min(discounted, price);
}
