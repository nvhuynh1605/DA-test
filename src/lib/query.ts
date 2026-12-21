import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './api';

/**
 * Cấu hình TanStack Query (cache dữ liệu gọi từ API).
 * Không thử lại với lỗi 4xx (sai dữ liệu, không có quyền...) — thử lại cũng vô ích.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
});

/** Khoá cache tập trung một chỗ để invalidate cho đúng */
export const queryKeys = {
  categories: ['categories'] as const,
  banners: ['banners'] as const,
  featured: ['products', 'featured'] as const,
  /** Nằm dưới 'products' => đổi giá (flash sale bắt đầu / kết thúc) làm mới cùng sản phẩm */
  flashSales: ['products', 'flash-sales'] as const,
  products: (params: object) => ['products', 'list', params] as const,
  productFacets: (params: object) => ['products', 'facets', params] as const,
  product: (slug: string) => ['products', 'detail', slug] as const,
  /** Ưu đãi mua kèm có sản phẩm này */
  bundles: (slug: string) => ['products', 'bundles', slug] as const,
  reviews: (slug: string, page: number) => ['products', 'reviews', slug, page] as const,
  questions: (slug: string, page: number) => ['products', 'questions', slug, page] as const,
  myQuestions: (slug: string, userId: string) => ['products', 'questions', slug, 'mine', userId] as const,
  /** Gắn với người dùng: đăng xuất / đổi tài khoản không dùng nhầm cache */
  myReview: (slug: string, userId: string) => ['products', 'my-review', slug, userId] as const,
  cart: (userId: string) => ['cart', userId] as const,
  /** Sổ địa chỉ của người dùng đang đăng nhập */
  addresses: (userId: string) => ['addresses', userId] as const,
  provinces: ['locations', 'provinces'] as const,
  vouchers: ['vouchers', 'collectible'] as const,
  voucherWallet: (userId: string) => ['vouchers', 'wallet', userId] as const,
  voucherIds: (userId: string) => ['vouchers', 'ids', userId] as const,
  tier: (userId: string) => ['account', 'tier', userId] as const,
  wards: (provinceCode: number) => ['locations', 'wards', provinceCode] as const,
  orders: (page: number) => ['orders', 'list', page] as const,
  order: (code: string) => ['orders', 'detail', code] as const,
  /** Đổi trả của 1 đơn (nằm dưới 'orders' => tự xoá khi đăng xuất cùng đơn hàng) */
  orderReturns: (code: string) => ['orders', 'returns', code] as const,
  /** Sản phẩm yêu thích của người dùng đang đăng nhập */
  wishlist: (userId: string) => ['wishlist', 'list', userId] as const,
  wishlistIds: (userId: string) => ['wishlist', 'ids', userId] as const,
  related: (slug: string) => ['products', 'related', slug] as const,
  boughtTogether: (ids: string[]) => ['products', 'bought-together', ...ids] as const,
  productsBySlugs: (slugs: string[]) => ['products', 'by-slugs', slugs] as const,
  /** Thông báo của người dùng đang đăng nhập */
  notifications: (userId: string) => ['notifications', userId] as const,
  stockAlerts: (productId: string, userId: string) => ['notifications', 'stock', productId, userId] as const,
  admin: ['admin'] as const,
};
