import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { API_URL } from '../lib/api';
import { queryKeys } from '../lib/query';
import { cartService } from '../services/cart';
import type { Cart, CartLine, Product } from '../types';
import { useAuth } from './auth-context';
import { CartContext, type CartContextValue } from './cart-context';

const STORAGE_KEY = 'dat.cart';
const MAX_QUANTITY = 99;

type LocalItem = { product: Product; quantity: number };

function loadLocalCart(): LocalItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LocalItem[]) : [];
  } catch {
    return [];
  }
}

/**
 * Giỏ hàng có 2 chế độ:
 * - Khách chưa đăng nhập (hoặc chưa có backend): lưu ở trình duyệt (localStorage)
 * - Đã đăng nhập + có backend: lưu trên server (đồng bộ giữa các thiết bị, kiểm tra tồn kho).
 *   Ngay sau khi đăng nhập, giỏ hàng ở trình duyệt được gộp vào tài khoản rồi xoá.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const serverMode = Boolean(API_URL && user);
  const cartKey = queryKeys.cart(user?.id ?? 'guest');

  const [localItems, setLocalItems] = useState<LocalItem[]>(loadLocalCart);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(localItems));
  }, [localItems]);

  const serverCart = useQuery({ queryKey: cartKey, queryFn: cartService.get, enabled: serverMode });
  const setServerCart = useCallback((cart: Cart) => queryClient.setQueryData(cartKey, cart), [queryClient, cartKey]);

  // Gộp giỏ hàng của khách vào tài khoản (1 lần cho mỗi lần đăng nhập)
  const mergedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!serverMode || !user || mergedFor.current === user.id) return;
    mergedFor.current = user.id;
    const pending = loadLocalCart();
    if (pending.length === 0) return;
    cartService
      .merge(pending.map((item) => ({ productId: item.product.id, quantity: item.quantity })))
      .then((cart) => {
        setServerCart(cart);
        setLocalItems([]);
      })
      .catch(() => {
        mergedFor.current = null; // thử lại lần sau
      });
  }, [serverMode, user, setServerCart]);

  const addItem = useCallback(
    async (product: Product, quantity = 1) => {
      if (serverMode) {
        setServerCart(await cartService.add(product.id, quantity));
        return;
      }
      setLocalItems((current) => {
        const existing = current.find((item) => item.product.id === product.id);
        if (!existing) return [...current, { product, quantity: Math.min(quantity, MAX_QUANTITY) }];
        return current.map((item) =>
          item === existing ? { ...item, quantity: Math.min(item.quantity + quantity, MAX_QUANTITY) } : item,
        );
      });
    },
    [serverMode, setServerCart],
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      if (serverMode) {
        setServerCart(await cartService.update(productId, quantity));
        return;
      }
      setLocalItems((current) =>
        current.map((item) =>
          item.product.id === productId ? { ...item, quantity: Math.min(Math.max(quantity, 1), MAX_QUANTITY) } : item,
        ),
      );
    },
    [serverMode, setServerCart],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      if (serverMode) {
        setServerCart(await cartService.remove(productId));
        return;
      }
      setLocalItems((current) => current.filter((item) => item.product.id !== productId));
    },
    [serverMode, setServerCart],
  );

  const clear = useCallback(async () => {
    if (serverMode) {
      await cartService.clear();
      setServerCart({ items: [], totalQuantity: 0, subtotal: 0 });
      return;
    }
    setLocalItems([]);
  }, [serverMode, setServerCart]);

  const refresh = useCallback(async () => {
    if (serverMode) await queryClient.invalidateQueries({ queryKey: ['cart'] });
  }, [serverMode, queryClient]);

  const value = useMemo<CartContextValue>(() => {
    const actions = { addItem, updateQuantity, removeItem, clear, refresh };
    if (serverMode) {
      const cart = serverCart.data;
      return {
        items: cart?.items ?? [],
        totalQuantity: cart?.totalQuantity ?? 0,
        subtotal: cart?.subtotal ?? 0,
        isLoading: serverCart.isPending,
        ...actions,
      };
    }
    const items: CartLine[] = localItems.map(({ product, quantity }) => ({
      product,
      quantity,
      available: true,
      lineTotal: product.price * quantity,
    }));
    return {
      items,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
      isLoading: false,
      ...actions,
    };
  }, [
    serverMode,
    serverCart.data,
    serverCart.isPending,
    localItems,
    addItem,
    updateQuantity,
    removeItem,
    clear,
    refresh,
  ]);

  return <CartContext value={value}>{children}</CartContext>;
}
