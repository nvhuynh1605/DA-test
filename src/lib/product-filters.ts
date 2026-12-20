import type { ProductFilterParams } from '../types';

/**
 * Bộ lọc trang sản phẩm — lưu trên URL để chia sẻ link / Back / Forward giữ đúng kết quả:
 *   ?category=a,b&q=&minPrice=&maxPrice=&rating=4&inStock=1&onSale=1&new=1&option=Màu sắc:Đen&option=Kích cỡ:42
 */
export type ProductFilters = {
  categories: string[];
  q: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock: boolean;
  onSale: boolean;
  newArrival: boolean;
  /** "Tên:Giá trị" */
  options: string[];
};

/** Tham số URL thuộc bộ lọc (đổi bất kỳ cái nào => về trang 1) */
export const FILTER_KEYS = [
  'category',
  'q',
  'minPrice',
  'maxPrice',
  'rating',
  'inStock',
  'onSale',
  'new',
  'option',
] as const;

const nonNegative = (value: string | null) => {
  if (value === null || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

export function readFilters(params: URLSearchParams): ProductFilters {
  const rating = Number(params.get('rating'));
  return {
    categories: (params.get('category') ?? '').split(',').filter(Boolean),
    q: params.get('q') ?? '',
    minPrice: nonNegative(params.get('minPrice')),
    maxPrice: nonNegative(params.get('maxPrice')),
    rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
    inStock: params.get('inStock') === '1',
    onSale: params.get('onSale') === '1',
    newArrival: params.get('new') === '1',
    options: [...new Set(params.getAll('option').filter((o) => o.indexOf(':') > 0))],
  };
}

/** Ghi bộ lọc vào URL (giữ các tham số khác như sort), luôn về trang 1 */
export function writeFilters(params: URLSearchParams, filters: ProductFilters) {
  const next = new URLSearchParams(params);
  for (const key of [...FILTER_KEYS, 'page']) next.delete(key);
  const set = (key: string, value: string | number | undefined | false) => {
    if (value !== undefined && value !== false && value !== '') next.set(key, String(value));
  };
  set('category', filters.categories.join(','));
  set('q', filters.q.trim());
  set('minPrice', filters.minPrice);
  set('maxPrice', filters.maxPrice);
  set('rating', filters.rating);
  set('inStock', filters.inStock && 1);
  set('onSale', filters.onSale && 1);
  set('new', filters.newArrival && 1);
  filters.options.forEach((o) => next.append('option', o));
  return next;
}

/** Tham số gọi API (giá trị trống bị bỏ khi dựng query string) */
export function toApiFilter(filters: ProductFilters): ProductFilterParams {
  return {
    category: filters.categories.join(',') || undefined,
    q: filters.q.trim() || undefined,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    rating: filters.rating,
    inStock: filters.inStock || undefined,
    onSale: filters.onSale || undefined,
    newArrival: filters.newArrival || undefined,
    option: filters.options.length ? filters.options : undefined,
  };
}

/** Số điều kiện lọc đang bật (không tính từ khoá — đã hiện ở ô tìm kiếm) */
export function countActiveFilters(f: ProductFilters) {
  return (
    f.categories.length +
    (f.minPrice !== undefined || f.maxPrice !== undefined ? 1 : 0) +
    (f.rating ? 1 : 0) +
    Number(f.inStock) +
    Number(f.onSale) +
    Number(f.newArrival) +
    f.options.length
  );
}

export const EMPTY_FILTERS: ProductFilters = {
  categories: [],
  q: '',
  inStock: false,
  onSale: false,
  newArrival: false,
  options: [],
};

export const optionKey = (name: string, value: string) => `${name}:${value}`;

export function splitOption(option: string) {
  const colon = option.indexOf(':');
  return { name: option.slice(0, colon), value: option.slice(colon + 1) };
}
