/**
 * Danh mục + sản phẩm (API công khai). Chưa có VITE_API_URL => lọc/sắp xếp trên dữ liệu mock.
 *
 *   GET /categories
 *   GET /products?category=a,b&q=&sort=&minPrice=&maxPrice=&rating=&inStock=&onSale=&newArrival=&option=&page=&size=
 *   GET /products/facets?(cùng tham số lọc)
 *   GET /products/featured?limit=
 *   GET /products/{slug}
 *   GET /products/{slug}/related?limit=
 *   GET /products/{slug}/bundles
 *   GET /products/by-slugs?slugs=a,b
 */
import { categories as mockCategories, featuredProducts as mockProducts } from '../data/mock';
import { API_URL, apiRequest, delay, toQueryString } from '../lib/api';
import { foldVietnamese } from '../lib/format';
import type {
  Bundle,
  Category,
  Page,
  Product,
  ProductDetail,
  ProductFacets,
  ProductFilterParams,
  ProductSearchParams,
} from '../types';

const normalize = foldVietnamese;

/** Sản phẩm mock khớp bộ lọc (mock không có tồn kho / phân loại: "còn hàng" luôn đúng, lọc phân loại => rỗng) */
function mockFilter(
  { category, q, minPrice, maxPrice, rating, onSale, newArrival, option }: ProductFilterParams,
  skip: Partial<Record<'category' | 'price' | 'rating' | 'onSale' | 'newArrival', boolean>> = {},
) {
  const slugs = category ? category.split(',') : [];
  const ids = new Set(mockCategories.filter((c) => slugs.includes(c.slug)).map((c) => c.id));
  return mockProducts.filter(
    (p) =>
      (skip.category || slugs.length === 0 || ids.has(p.categoryId)) &&
      (!q || normalize(p.name).includes(normalize(q))) &&
      (skip.price || minPrice === undefined || p.price >= minPrice) &&
      (skip.price || maxPrice === undefined || p.price <= maxPrice) &&
      (skip.rating || rating === undefined || p.rating >= rating) &&
      (skip.onSale || !onSale || (p.originalPrice ?? 0) > p.price) &&
      (skip.newArrival || !newArrival || Boolean(p.isNew)) &&
      !option?.length,
  );
}

function mockSearch({ sort = 'newest', page = 1, size = 12, ...filter }: ProductSearchParams) {
  let items = mockFilter(filter);
  const comparators: Record<string, (a: Product, b: Product) => number> = {
    newest: () => 0,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    best_selling: (a, b) => b.soldCount - a.soldCount,
    rating: (a, b) => b.rating - a.rating,
  };
  items = [...items].sort(comparators[sort]);
  const result: Page<Product> = {
    items: items.slice((page - 1) * size, page * size),
    page,
    size,
    totalItems: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / size)),
  };
  return result;
}

function mockFacets(filter: ProductFilterParams): ProductFacets {
  const byCategory = mockFilter(filter, { category: true });
  const byPrice = mockFilter(filter, { price: true }).map((p) => p.price);
  const byRating = mockFilter(filter, { rating: true });
  return {
    total: mockFilter(filter).length,
    categories: mockCategories.map((c) => ({
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      count: byCategory.filter((p) => p.categoryId === c.id).length,
    })),
    price: byPrice.length ? { min: Math.min(...byPrice), max: Math.max(...byPrice) } : null,
    ratings: [4, 3].map((min) => ({ min, count: byRating.filter((p) => p.rating >= min).length })),
    inStock: mockFilter(filter).length,
    onSale: mockFilter({ ...filter, onSale: true }, { onSale: false }).length,
    newArrival: mockFilter({ ...filter, newArrival: true }).length,
    options: [],
  };
}

export const catalogService = {
  async categories(): Promise<Category[]> {
    if (API_URL) return apiRequest<Category[]>('/categories');
    return mockCategories;
  },

  async featured(limit = 8): Promise<Product[]> {
    if (API_URL) return apiRequest<Product[]>(`/products/featured${toQueryString({ limit })}`);
    return mockProducts.slice(0, limit);
  },

  async search(params: ProductSearchParams): Promise<Page<Product>> {
    if (API_URL) return apiRequest<Page<Product>>(`/products${toQueryString(params)}`);
    await delay(300);
    return mockSearch(params);
  },

  /** Số sản phẩm theo từng lựa chọn lọc + khoảng giá (cùng tham số lọc với search) */
  async facets(params: ProductFilterParams): Promise<ProductFacets> {
    if (API_URL) return apiRequest<ProductFacets>(`/products/facets${toQueryString(params)}`);
    return mockFacets(params);
  },

  /** Sản phẩm liên quan: cùng danh mục, bán chạy trước */
  async related(slug: string, limit = 8): Promise<Product[]> {
    if (API_URL)
      return apiRequest<Product[]>(`/products/${encodeURIComponent(slug)}/related${toQueryString({ limit })}`);
    const current = mockProducts.find((p) => p.slug === slug);
    return mockProducts
      .filter((p) => p.slug !== slug)
      .sort((a, b) => Number(b.categoryId === current?.categoryId) - Number(a.categoryId === current?.categoryId))
      .slice(0, limit);
  },

  /** Thường được mua cùng các sản phẩm này (chung ít nhất 2 đơn hàng; mock: không có) */
  async boughtTogether(ids: string[], limit = 4): Promise<Product[]> {
    if (ids.length === 0 || !API_URL) return [];
    return apiRequest<Product[]>(`/products/bought-together${toQueryString({ ids: ids.join(','), limit })}`);
  },

  /** Ưu đãi mua kèm đang áp dụng có sản phẩm này (mock: không có) */
  async bundles(slug: string): Promise<Bundle[]> {
    if (API_URL) return apiRequest<Bundle[]>(`/products/${encodeURIComponent(slug)}/bundles`);
    return [];
  },

  /** Nhiều sản phẩm theo slug, giữ nguyên thứ tự (sản phẩm không còn bán bị bỏ qua) */
  async bySlugs(slugs: string[]): Promise<Product[]> {
    if (slugs.length === 0) return [];
    if (API_URL) return apiRequest<Product[]>(`/products/by-slugs${toQueryString({ slugs: slugs.join(',') })}`);
    return slugs.flatMap((slug) => mockProducts.filter((p) => p.slug === slug));
  },

  async product(slug: string): Promise<ProductDetail | null> {
    if (API_URL) return apiRequest<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
    await delay(300);
    const product = mockProducts.find((p) => p.slug === slug);
    if (!product) return null;
    const category = mockCategories.find((c) => c.id === product.categoryId)!;
    return { ...product, stock: 99, description: null, category };
  },
};
