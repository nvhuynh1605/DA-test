import { absoluteUrl } from './seo';

/** Mã giới thiệu lấy từ link ?ref= — giữ lại tới khi đăng ký xong (khách có thể xem vài trang trước khi đăng ký) */
const STORAGE_KEY = 'dat.referralCode';

export const referralStorage = {
  get: () => localStorage.getItem(STORAGE_KEY),
  set: (code: string) => localStorage.setItem(STORAGE_KEY, code.trim().toUpperCase()),
  clear: () => localStorage.removeItem(STORAGE_KEY),
};

/** Link mời bạn: trang đăng ký kèm mã */
export function referralLink(code: string) {
  return absoluteUrl(`/register?ref=${encodeURIComponent(code)}`);
}
