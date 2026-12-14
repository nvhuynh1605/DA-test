/**
 * Danh mục + sản phẩm (API công khai). Chưa có VITE_API_URL => lọc/sắp xếp trên dữ liệu mock.
 *
 *   GET /categories
 *   GET /products?category=&q=&sort=&minPrice=&maxPrice=&page=&size=
 *   GET /products/featured?limit=
 *   GET /products/{slug}
 *   GET /products/{slug}/related?limit=
 *   GET /products/by-slugs?slugs=a,b
 */
import { categories as mockCategories, featuredProducts as mockProducts } from '../data/mock';
import { API_URL, apiRequest, delay, toQueryString } from '../lib/api';
import type { Category, Page, Product, ProductDetail, ProductSearchParams } from '../types';

/** Bỏ dấu + chữ thường để tìm "ao thun" ra "Áo thun" (giống backend) */
const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

function mockSearch({ category, q, sort = 'newest', minPrice, maxPrice, page = 1, size = 12 }: ProductSearchParams) {
  const categoryId = mockCategories.find((c) => c.slug === category)?.id;
  let items = mockProducts.filter(
    (p) =>
      (!category || p.categoryId === categoryId) &&
      (!q || normalize(p.name).includes(normalize(q))) &&
      (minPrice === undefined || p.price >= minPrice) &&
      (maxPrice === undefined || p.price <= maxPrice),
  );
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
