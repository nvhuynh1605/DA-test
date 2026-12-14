/**
 * Sản phẩm yêu thích (cần đăng nhập).
 *   GET    /account/wishlist             danh sách sản phẩm (mới thêm trước)
 *   GET    /account/wishlist/ids         chỉ id — để tô trái tim trên danh sách sản phẩm
 *   PUT    /account/wishlist/{productId} thêm (đã có thì bỏ qua)
 *   DELETE /account/wishlist/{productId} bỏ
 */
import { apiRequest, apiSend } from '../lib/api';
import type { Product } from '../types';

export const wishlistService = {
  list: () => apiRequest<Product[]>('/account/wishlist'),
  ids: () => apiRequest<string[]>('/account/wishlist/ids'),
  add: (productId: string) => apiSend<void>('PUT', `/account/wishlist/${productId}`),
  remove: (productId: string) => apiSend<void>('DELETE', `/account/wishlist/${productId}`),
};
