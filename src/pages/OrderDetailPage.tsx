import { useEffect, useRef, useState } from 'react';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Input, Popconfirm, Result, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router';
import { OrderDetailView } from '../components/order/OrderDetailView';
import { ReorderButton } from '../components/order/ReorderButton';
import { OrderReturns } from '../components/returns/OrderReturns';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { useAuth } from '../contexts/auth-context';
import { ApiError } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { queryKeys } from '../lib/query';
import { ROUTES } from '../routes';
import { orderService } from '../services/orders';

export function OrderDetailPage() {
  const { code = '' } = useParams();
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const justPlaced = Boolean((location.state as { justPlaced?: boolean } | null)?.justPlaced);
  const [reason, setReason] = useState('');

  const {
    data: order,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.order(code),
    queryFn: () => orderService.get(code),
    // Đơn chuyển khoản đang chờ và cửa hàng tự xác nhận khi tiền về => hỏi lại mỗi 10 giây
    refetchInterval: (query) => {
      const current = query.state.data;
      return current?.status === 'PENDING' && current.bankTransfer?.autoConfirm ? 10_000 : false;
    },
  });

  // Báo cho khách khi đơn vừa được tự xác nhận trong lúc đang mở trang
  const previousStatus = useRef(order?.status);
  useEffect(() => {
    if (previousStatus.current === 'PENDING' && order?.status === 'CONFIRMED' && order.bankTransfer) {
      void message.success(t('orders.bank.received'));
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
    }
    previousStatus.current = order?.status;
  }, [order, message, t, queryClient]);

  const cancel = useMutation({
    mutationFn: () => orderService.cancel(code, reason.trim()),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.order(code), updated);
      void queryClient.invalidateQueries({ queryKey: ['orders', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void message.success(t('orders.cancelled'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  const backLink = (
    <Link to={ROUTES.orders} className="inline-flex items-center gap-2 font-medium text-brand-600 hover:text-brand-700">
      <ArrowLeftOutlined /> {t('orders.backToOrders')}
    </Link>
  );

  if (isPending) {
    return (
      <PageContainer className="max-w-4xl">
        <Skeleton active paragraph={{ rows: 10 }} />
      </PageContainer>
    );
  }
  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <PageContainer className="max-w-4xl">
          <Result status="404" title={t('orders.notFound')} extra={backLink} />
        </PageContainer>
      );
    }
    return <LoadError error={error} onRetry={() => void refetch()} />;
  }

  // Mua lại: đơn đã xong (đã giao / đã huỷ)
  const canReorder = order.status === 'DELIVERED' || order.status === 'CANCELLED';

  return (
    <PageContainer className="max-w-4xl">
      {justPlaced && (
        <Result
          status="success"
          title={t('orders.successTitle')}
          subTitle={t('orders.successDescription', { email: user?.email ?? '' })}
          className="mb-6 rounded-2xl bg-white py-8"
        />
      )}
      <div className="mb-4">{backLink}</div>
      <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-6">
        <OrderDetailView
          order={order}
          actions={
            (canReorder || order.cancellable) && (
              <>
                {canReorder && <ReorderButton code={order.code} total={order.items.length} />}
                {order.cancellable && (
                  <Popconfirm
                    title={t('orders.cancelConfirm')}
                    description={
                      <Input.TextArea
                        rows={2}
                        maxLength={500}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={t('orders.cancelReasonPlaceholder')}
                        className="mt-2 w-64"
                      />
                    }
                    onConfirm={() => cancel.mutateAsync().catch(() => undefined)}
                    okText={t('orders.cancel')}
                    cancelText={t('common.actions.back')}
                    okButtonProps={{ danger: true }}
                  >
                    <Button danger loading={cancel.isPending}>
                      {t('orders.cancel')}
                    </Button>
                  </Popconfirm>
                )}
              </>
            )
          }
        />
      </div>
      {/* Đơn đã giao: gửi / theo dõi yêu cầu đổi trả */}
      {order.status === 'DELIVERED' && (
        <div className="mt-6">
          <OrderReturns order={order} />
        </div>
      )}
    </PageContainer>
  );
}
