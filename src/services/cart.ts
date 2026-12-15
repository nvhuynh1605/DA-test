/** Giỏ hàng trên server (người dùng đã đăng nhập). Mọi thao tác trả về giỏ hàng mới nhất. */
import { apiRequest, apiSend } from '../lib/api';
import type { Cart } from '../types';

/** Đường dẫn 1 dòng hàng: sản phẩm có biến thể thì kèm ?variantId= */
function linePath(productId: string, variantId?: string | null) {
  const base = `/cart/items/${encodeURIComponent(productId)}`;
  return variantId ? `${base}?variantId=${encodeURIComponent(variantId)}` : base;
}

export const cartService = {
  get: () => apiRequest<Cart>('/cart'),

  add: (productId: string, quantity: number, variantId?: string | null) =>
    apiSend<Cart>('POST', '/cart/items', { productId, variantId: variantId ?? null, quantity }),

  update: (productId: string, quantity: number, variantId?: string | null) =>
    apiSend<Cart>('PUT', linePath(productId, variantId), { quantity }),

  remove: (productId: string, variantId?: string | null) => apiSend<Cart>('DELETE', linePath(productId, variantId)),

  clear: () => apiSend<void>('DELETE', '/cart'),

  /** Gộp giỏ hàng lưu ở trình duyệt (lúc chưa đăng nhập) vào tài khoản */
  merge: (items: { productId: string; variantId?: string | null; quantity: number }[]) =>
    apiSend<Cart>('POST', '/cart/merge', { items }),
};
