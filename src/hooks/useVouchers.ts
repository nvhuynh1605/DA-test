import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { getErrorMessage } from '../lib/errors';
import { queryKeys } from '../lib/query';
import { ROUTES } from '../routes';
import { voucherService } from '../services/vouchers';

/** Mã đang cho lưu (trang Mã giảm giá) */
export function useCollectibleVouchers() {
  return useQuery({ queryKey: queryKeys.vouchers, queryFn: voucherService.collectible });
}

/** Ví voucher của người đang đăng nhập */
export function useVoucherWallet(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.voucherWallet(user?.id ?? ''),
    queryFn: voucherService.wallet,
    enabled: Boolean(user) && enabled,
  });
}

export function useMemberTier() {
  const { user } = useAuth();
  return useQuery({
    queryKey: queryKeys.tier(user?.id ?? ''),
    queryFn: voucherService.tier,
    enabled: Boolean(user),
  });
}

/** Id mã đã lưu + lưu / bỏ lưu. Chưa đăng nhập mà bấm lưu => sang trang đăng nhập rồi quay lại. */
export function useSaveVoucher() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const ids = useQuery({
    queryKey: queryKeys.voucherIds(user?.id ?? ''),
    queryFn: voucherService.savedIds,
    enabled: Boolean(user),
  });
  const saved = new Set(ids.data ?? []);

  const mutation = useMutation({
    mutationFn: ({ id, save }: { id: string; save: boolean }) =>
      save ? voucherService.save(id) : voucherService.remove(id),
    onSuccess: (_, { save }) => {
      void queryClient.invalidateQueries({ queryKey: ['vouchers'] });
      void message.success(save ? t('vouchers.saved') : t('vouchers.removed'));
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  const toggle = (id: string) => {
    if (!user) {
      navigate(ROUTES.login, { state: { from: ROUTES.vouchers } });
      return;
    }
    mutation.mutate({ id, save: !saved.has(id) });
  };

  return { saved, toggle, pendingId: mutation.isPending ? mutation.variables?.id : undefined };
}
