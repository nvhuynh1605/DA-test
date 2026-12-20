import { createContext, useContext } from 'react';
import type { AppliedBundle, CartLine, Product, ProductVariant } from '../types';

export type CartContextValue = {
  items: CartLine[];
  totalQuantity: number;
  /** Tổng tiền các sản phẩm còn mua được */
  subtotal: number;
  /** Giảm giá mua kèm (chỉ giỏ hàng trên server; giỏ của khách chưa đăng nhập = 0) */
  bundleDiscount: number;
  bundles: AppliedBundle[];
  /** true khi đang tải giỏ hàng từ server lần đầu */
  isLoading: boolean;
  /**
   * Các hàm dưới đây có thể ném ApiError (vd: OUT_OF_STOCK) — nơi gọi tự hiển thị lỗi.
   * Sản phẩm có biến thể: truyền biến thể đã chọn; mỗi (sản phẩm, biến thể) là 1 dòng.
   */
  addItem: (product: Product, quantity?: number, variant?: ProductVariant | null) => Promise<void>;
  updateQuantity: (line: CartLine, quantity: number) => Promise<void>;
  removeItem: (line: CartLine) => Promise<void>;
  clear: () => Promise<void>;
  /** Tải lại giỏ hàng từ server (vd: sau khi đặt hàng) */
  refresh: () => Promise<void>;
};

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart phải được dùng bên trong <CartProvider>');
  return context;
}

/** Khoá duy nhất của 1 dòng giỏ hàng (sản phẩm + biến thể) — dùng làm React key */
export function cartLineKey(line: Pick<CartLine, 'product' | 'variant'>) {
  return line.variant ? `${line.product.id}:${line.variant.id}` : line.product.id;
}
