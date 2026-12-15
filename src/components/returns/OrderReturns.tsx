import { useState } from 'react';
import { RollbackOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Popconfirm, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { returnService } from '../../services/returns';
import type { Order } from '../../types';
import { ReturnRequestForm } from './ReturnRequestForm';
import { ReturnRequestView } from './ReturnRequestView';

/** Khu vực "Đổi trả / hoàn tiền" ở trang chi tiết đơn đã giao: các yêu cầu đã gửi + nút gửi yêu cầu mới */
export function OrderReturns({ order }: { order: Order }) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const key = queryKeys.orderReturns(order.code);

  const { data, isPending } = useQuery({ queryKey: key, queryFn: () => returnService.eligibility(order.code) });

  const cancel = useMutation({
    mutationFn: (code: string) => returnService.cancel(code),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: key });
      void message.success(t('returns.cancelled'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isPending) return <Skeleton active paragraph={{ rows: 3 }} />;
  if (!data?.enabled) return null;

  return (
    <section id="returns" className="scroll-mt-24 rounded-2xl border border-slate-100 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t('returns.title')}</h2>
          {data.deadline && (
            <p className="text-sm text-slate-500">
              {t('returns.deadline', { date: formatDate(data.deadline, i18n.language), days: data.windowDays })}
            </p>
          )}
        </div>
        {data.canRequest && (
          <Button type="primary" icon={<RollbackOutlined />} onClick={() => setFormOpen(true)}>
            {t('returns.request')}
          </Button>
        )}
      </div>

      {!data.canRequest && data.blockedReason && (
        <Alert type="info" showIcon title={data.blockedReason} className="mb-4" />
      )}

      {data.requests.length > 0 && (
        <div className="space-y-6">
          {data.requests.map((request) => (
            <div key={request.code} className="rounded-xl bg-slate-50 p-4">
              <ReturnRequestView
                request={request}
                actions={
                  request.cancellable && (
                    <Popconfirm
                      title={t('returns.cancelConfirm')}
                      onConfirm={() => cancel.mutateAsync(request.code).catch(() => undefined)}
                      okButtonProps={{ danger: true }}
                    >
                      <Button danger loading={cancel.isPending && cancel.variables === request.code}>
                        {t('returns.cancel')}
                      </Button>
                    </Popconfirm>
                  )
                }
              />
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <ReturnRequestForm
          order={order}
          items={data.items}
          onClose={() => setFormOpen(false)}
          onCreated={() => {
            setFormOpen(false);
            void queryClient.invalidateQueries({ queryKey: key });
            void message.success(t('returns.created'));
          }}
        />
      )}
    </section>
  );
}
