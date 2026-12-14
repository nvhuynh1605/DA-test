import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { API_URL } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { queryKeys } from '../lib/query';
import { ROUTES } from '../routes';
import { wishlistService } from '../services/wishlist';
import type { Product } from '../types';

/**
 * Trạng thái "yêu thích" của sản phẩm + bật / tắt (cập nhật giao diện ngay, lỗi thì trả lại như cũ).
 * Chưa đăng nhập => chuyển tới trang đăng nhập rồi quay lại trang hiện tại.
 */
export function useWishlist() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';
  const idsKey = queryKeys.wishlistIds(userId);

  const idsQuery = useQuery({
    queryKey: idsKey,
    queryFn: wishlistService.ids,
    enabled: Boolean(API_URL && user),
    staleTime: 5 * 60_000,
  });
  const ids = useMemo(() => new Set(idsQuery.data ?? []), [idsQuery.data]);

  const mutation = useMutation({
    mutationFn: ({ product, liked }: { product: Product; liked: boolean }) =>
      liked ? wishlistService.add(product.id) : wishlistService.remove(product.id),
    onMutate: async ({ product, liked }) => {
      await queryClient.cancelQueries({ queryKey: idsKey });
      const previous = queryClient.getQueryData<string[]>(idsKey);
      queryClient.setQueryData<string[]>(idsKey, (old = []) =>
        liked ? [...old.filter((id) => id !== product.id), product.id] : old.filter((id) => id !== product.id),
      );
      return { previous };
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(idsKey, context?.previous);
      void message.error(getErrorMessage(error, t));
    },
    onSuccess: (_data, { product, liked }) => {
      void message.success(t(liked ? 'wishlist.added' : 'wishlist.removed', { name: product.name }));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist(userId) });
    },
  });

  const toggle = (product: Product) => {
    if (!user) {
      navigate(ROUTES.login, { state: { from: location.pathname + location.search } });
      return;
    }
    mutation.mutate({ product, liked: !ids.has(product.id) });
  };

  return {
    /** Có backend thì mới có tính năng yêu thích */
    enabled: Boolean(API_URL),
    has: (productId: string) => ids.has(productId),
    toggle,
  };
}
