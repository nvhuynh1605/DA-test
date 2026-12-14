/** Sản phẩm đã xem gần đây: lưu slug trong localStorage của trình duyệt (mới nhất trước) */
const KEY = 'dat.recentlyViewed';
const MAX = 12;

export function getRecentlyViewed(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((s): s is string => typeof s === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function recordView(slug: string) {
  try {
    const next = [slug, ...getRecentlyViewed().filter((s) => s !== slug)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Trình duyệt chặn localStorage (chế độ riêng tư...) => bỏ qua
  }
}
