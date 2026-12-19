import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { API_URL } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { queryKeys } from '../../lib/query';
import { ROUTES } from '../../routes';
import { notificationService } from '../../services/notifications';

/**
 * "Báo khi có hàng" cho sản phẩm / phân loại đang hết hàng. Có hàng trở lại => thông báo ở chuông.
 * Chưa đăng nhập => chuyển tới trang đăng nhập rồi quay lại.
 */
export function StockAlertButton({
  productId,
  variantId,
  onNeedVariant,
}: {
  productId: string;
  variantId?: string | null;
  /** Sản phẩm có phân loại mà chưa chọn => gọi hàm này (hiện lỗi "vui lòng chọn") thay vì đăng ký */
  onNeedVariant?: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const key = queryKeys.stockAlerts(productId, user?.id ?? '');

  const { data: status } = useQuery({
    queryKey: key,
    queryFn: () => notificationService.stockAlerts(productId),
    enabled: Boolean(API_URL && user),
  });
  const subscribed = variantId ? (status?.variantIds.includes(variantId) ?? false) : (status?.product ?? false);

  const mutation = useMutation({
    mutationFn: (subscribe: boolean) =>
      subscribe
        ? notificationService.subscribeStock(productId, variantId)
        : notificationService.unsubscribeStock(productId, variantId),
    onSuccess: (next, subscribe) => {
      queryClient.setQueryData(key, next);
      void message.success(t(subscribe ? 'notifications.stock.subscribed' : 'notifications.stock.unsubscribed'));
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  if (!API_URL) return null;

  const onClick = () => {
    if (!user) {
      navigate(ROUTES.login, { state: { from: location.pathname + location.search } });
      return;
    }
    if (onNeedVariant && !variantId) {
      onNeedVariant();
      return;
    }
    mutation.mutate(!subscribed);
  };

  return subscribed ? (
    <div className="flex flex-1 flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-700">
      <CheckOutlined aria-hidden />
      <span className="flex-1">{t('notifications.stock.waiting')}</span>
      <Button type="link" size="small" className="!px-0" loading={mutation.isPending} onClick={onClick}>
        {t('notifications.stock.cancel')}
      </Button>
    </div>
  ) : (
    <Button
      size="large"
      type="primary"
      ghost
      icon={<BellOutlined />}
      loading={mutation.isPending}
      onClick={onClick}
      className="sm:flex-1"
    >
      {t('notifications.stock.notifyMe')}
    </Button>
  );
}
