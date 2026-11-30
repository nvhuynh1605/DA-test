import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Product } from '../types';
import { CartContext, type CartContextValue, type CartItem } from './cart-context';

const STORAGE_KEY = 'dat.cart';

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

/**
 * Giỏ hàng phía client (lưu localStorage).
 * Khi có backend: đồng bộ giỏ hàng với server sau khi người dùng đăng nhập.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [...current, { product, quantity }];
    });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      addItem,
    }),
    [items, addItem],
  );

  return <CartContext value={value}>{children}</CartContext>;
}
