/**
 * Địa chỉ dùng cho SEO: canonical, og:url, JSON-LD.
 * VITE_SITE_URL = địa chỉ thật của cửa hàng (vd https://dat.vn); chưa đặt => dùng địa chỉ đang mở.
 */
import { API_URL, mediaUrl } from './api';

export const SITE_NAME = 'DAT';

export function siteUrl() {
  const configured = import.meta.env.VITE_SITE_URL;
  return (configured || window.location.origin).replace(/\/+$/, '');
}

/** "/products/abc" => "https://dat.vn/products/abc" */
export function absoluteUrl(path: string) {
  return new URL(path, `${siteUrl()}/`).toString();
}

/** Ảnh (kể cả ảnh /uploads của backend) => link tuyệt đối; undefined nếu không có */
export function absoluteImage(url: string | null | undefined) {
  const resolved = mediaUrl(url);
  if (!resolved) return undefined;
  return new URL(resolved, window.location.origin).toString();
}

/**
 * Link chia sẻ sản phẩm lên mạng xã hội: trang của backend có sẵn thẻ Open Graph (crawler của Facebook / Zalo
 * không chạy JavaScript) rồi chuyển ngay sang trang sản phẩm. Chưa có backend => link trang sản phẩm.
 */
export function productShareUrl(slug: string) {
  if (!API_URL) return absoluteUrl(`/products/${encodeURIComponent(slug)}`);
  return new URL(
    `${API_URL.replace(/\/+$/, '')}/share/products/${encodeURIComponent(slug)}`,
    window.location.origin,
  ).toString();
}

const DESCRIPTION_LENGTH = 160;

/** Mô tả ngắn cho thẻ meta: gộp khoảng trắng, cắt ở ranh giới từ */
export function summarize(text: string | null | undefined, max = DESCRIPTION_LENGTH) {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${space > max / 2 ? cut.slice(0, space) : cut}…`;
}
