/** Giỏ hàng trên server (người dùng đã đăng nhập). Mọi thao tác trả về giỏ hàng mới nhất. */
import { apiRequest, apiSend } from '../lib/api';
import type { Cart } from '../types';

export const cartService = {
  get: () => apiRequest<Cart>('/cart'),

  add: (productId: string, quantity: number) => apiSend<Cart>('POST', '/cart/items', { productId, quantity }),

  update: (productId: string, quantity: number) =>
    apiSend<Cart>('PUT', `/cart/items/${encodeURIComponent(productId)}`, { quantity }),

  remove: (productId: string) => apiSend<Cart>('DELETE', `/cart/items/${encodeURIComponent(productId)}`),

  clear: () => apiSend<void>('DELETE', '/cart'),

  /** Gộp giỏ hàng lưu ở trình duyệt (lúc chưa đăng nhập) vào tài khoản */
  merge: (items: { productId: string; quantity: number }[]) => apiSend<Cart>('POST', '/cart/merge', { items }),
};
