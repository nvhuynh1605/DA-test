import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Alert, Select, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LoadError } from '../../components/ui/LoadError';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { adminService } from '../../services/admin';
import type { PaymentResult, PaymentTransaction } from '../../types';

const PAGE_SIZE = 20;

const RESULT_COLOR: Record<PaymentResult, string> = {
  CONFIRMED: 'green',
  ORDER_NOT_FOUND: 'orange',
  UNDERPAID: 'red',
  NOT_APPLICABLE: 'default',
};

const RESULTS: PaymentResult[] = ['CONFIRMED', 'ORDER_NOT_FOUND', 'UNDERPAID', 'NOT_APPLICABLE'];

/** Đối soát: mọi khoản tiền vào nhận qua webhook SePay, kể cả khoản không khớp đơn nào */
export function AdminPaymentsPage() {
  const { t, i18n } = useTranslation();
  const [filters, setFilters] = useState<{ result?: PaymentResult; page: number }>({ page: 1 });

  const settings = useQuery({ queryKey: ['admin', 'payments', 'settings'], queryFn: adminService.paymentSettings });
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'payments', filters],
    queryFn: () => adminService.payments({ ...filters, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.payments.title')}</h1>

      {settings.data && (
        <Alert
          type={settings.data.autoConfirm ? 'success' : 'info'}
          showIcon
          title={
            settings.data.autoConfirm
              ? t('admin.payments.autoOn')
              : t('admin.payments.autoOff', { path: settings.data.webhookPath })
          }
        />
      )}

      <Select<PaymentResult | undefined>
        allowClear
        placeholder={t('admin.payments.resultLabel')}
        value={filters.result}
        onChange={(result) => setFilters({ result, page: 1 })}
        options={RESULTS.map((r) => ({ value: r, label: t(`admin.payments.result.${r}`) }))}
        className="w-60"
        aria-label={t('admin.payments.resultLabel')}
      />

      <Table<PaymentTransaction>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 900 }}
        locale={{ emptyText: t('admin.payments.empty') }}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          {
            title: t('admin.payments.receivedAt'),
            dataIndex: 'receivedAt',
            width: 150,
            render: (_, p) => formatDateTime(p.transferredAt ?? p.receivedAt, i18n.language),
          },
          {
            title: t('admin.payments.amount'),
            dataIndex: 'amount',
            align: 'right',
            width: 130,
            render: (amount: number) => <span className="font-medium">{formatPrice(amount)}</span>,
          },
          {
            title: t('admin.payments.content'),
            dataIndex: 'content',
            render: (_, p) => (
              <div className="min-w-48">
                <p className="break-words text-slate-800">{p.content || '—'}</p>
                <p className="text-xs text-slate-500">{[p.gateway, p.referenceCode].filter(Boolean).join(' · ')}</p>
              </div>
            ),
          },
          {
            title: t('admin.payments.order'),
            dataIndex: 'orderCode',
            width: 170,
            render: (code?: string | null) =>
              code ? (
                <Link to={`${ROUTES.adminOrders}?code=${encodeURIComponent(code)}`} className="font-mono">
                  {code}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            title: t('admin.payments.resultLabel'),
            dataIndex: 'result',
            width: 200,
            render: (_, p) => (
              <div>
                <Tag color={RESULT_COLOR[p.result]} className="m-0">
                  {t(`admin.payments.result.${p.result}`)}
                </Tag>
                {p.note && <p className="mt-1 text-xs text-slate-500">{p.note}</p>}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
