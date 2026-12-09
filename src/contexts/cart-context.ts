import { createContext, useContext } from 'react';
import type { CartLine, Product } from '../types';

export type CartContextValue = {
  items: CartLine[];
  totalQuantity: number;
  /** Tổng tiền các sản phẩm còn mua được */
  subtotal: number;
  /** true khi đang tải giỏ hàng từ server lần đầu */
  isLoading: boolean;
  /** Các hàm dưới đây có thể ném ApiError (vd: OUT_OF_STOCK) — nơi gọi tự hiển thị lỗi */
  addItem: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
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
