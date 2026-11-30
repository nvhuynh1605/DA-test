import { createContext, useContext } from 'react';
import type { Product } from '../types';

export type CartItem = { product: Product; quantity: number };

export type CartContextValue = {
  items: CartItem[];
  totalQuantity: number;
  addItem: (product: Product, quantity?: number) => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart phải được dùng bên trong <CartProvider>');
  return context;
}
