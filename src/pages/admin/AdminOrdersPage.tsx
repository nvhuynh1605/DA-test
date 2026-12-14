import { useState } from 'react';
import { FileExcelOutlined, PrinterOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, DatePicker, Drawer, Input, Popconfirm, Segmented, Skeleton, Table } from 'antd';
import type { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { OrderDetailView } from '../../components/order/OrderDetailView';
import { OrderStatusTag } from '../../components/order/OrderStatusTag';
import { LoadError } from '../../components/ui/LoadError';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { NEXT_STATUSES } from '../../lib/order-status';
import { ROUTES } from '../../routes';
import { adminService } from '../../services/admin';
import type { OrderStatus, OrderSummary } from '../../types';

const PAGE_SIZE = 20;
const STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED'];

/** Bộ lọc nằm trên URL (?status=&q=&page=&code=) => link từ dashboard mở đúng chỗ */
export function AdminOrdersPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const statusParam = params.get('status') as OrderStatus | null;
  const status = statusParam && STATUSES.includes(statusParam) ? statusParam : undefined;
  const q = params.get('q') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const openCode = params.get('code');

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };

  const search = { status, q, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'orders', search],
    queryFn: () => adminService.orders(search),
    placeholderData: keepPreviousData,
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.orders')}</h1>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={status ?? 'ALL'}
          onChange={(value) => update({ status: value === 'ALL' ? null : String(value), page: null })}
          options={[
            { value: 'ALL', label: t('admin.all') },
            ...STATUSES.map((s) => ({ value: s, label: t(`orders.status.${s}`) })),
          ]}
          className="max-w-full overflow-x-auto"
        />
        <Input.Search
          allowClear
          defaultValue={q}
          placeholder={t('admin.orders.searchPlaceholder')}
          onSearch={(value) => update({ q: value.trim() || null, page: null })}
          className="max-w-xs"
        />
        <ExportOrders status={status} q={q} />
      </div>

      <Table<OrderSummary>
        rowKey="code"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 800 }}
        onRow={(order) => ({ onClick: () => update({ code: order.code }), className: 'cursor-pointer' })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('orders.code'),
            dataIndex: 'code',
            render: (code: string, o) => (
              <>
                <p className="font-medium text-brand-600">{code}</p>
                <p className="text-xs text-slate-500">{t('orders.itemCount', { count: o.itemCount })}</p>
              </>
            ),
          },
          {
            title: t('admin.orders.customer'),
            key: 'customer',
            render: (_, o) => (
              <>
                <p>{o.recipientName}</p>
                <p className="text-xs text-slate-500">
                  {o.phone} · {o.customer.email}
                </p>
              </>
            ),
          },
          {
            title: t('admin.orders.date'),
            dataIndex: 'createdAt',
            width: 160,
            render: (v: string) => formatDateTime(v, i18n.language),
          },
          {
            title: t('orders.paymentMethod'),
            dataIndex: 'paymentMethod',
            width: 170,
            render: (m) => t(`orders.payment.${m}`),
          },
          {
            title: t('orders.total'),
            dataIndex: 'total',
            align: 'right',
            width: 130,
            render: (v: number) => <b>{formatPrice(v)}</b>,
          },
          {
            title: t('admin.products.status'),
            dataIndex: 'status',
            width: 130,
            render: (s: OrderStatus) => <OrderStatusTag status={s} />,
          },
        ]}
      />

      <Drawer
        open={Boolean(openCode)}
        onClose={() => update({ code: null })}
        size={720}
        title={openCode ? `${t('orders.detail')} #${openCode}` : undefined}
        extra={
          openCode && (
            <Button icon={<PrinterOutlined />} href={ROUTES.adminOrderPrint(openCode)} target="_blank" rel="noopener">
              {t('admin.orders.print')}
            </Button>
          )
        }
        destroyOnHidden
      >
        {openCode && <AdminOrderDetail code={openCode} />}
      </Drawer>
    </div>
  );
}

/** Xuất Excel theo bộ lọc đang chọn + khoảng ngày đặt (tuỳ chọn) */
function ExportOrders({ status, q }: { status?: OrderStatus; q?: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [range, setRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [loading, setLoading] = useState(false);

  const download = async () => {
    setLoading(true);
    try {
      await adminService.exportOrders({
        status,
        q,
        from: range?.[0]?.format('YYYY-MM-DD'),
        to: range?.[1]?.format('YYYY-MM-DD'),
      });
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
      <DatePicker.RangePicker
        value={range}
        onChange={(value) => setRange(value)}
        format="DD/MM/YYYY"
        allowEmpty={[true, true]}
        placeholder={[t('admin.orders.export.from'), t('admin.orders.export.to')]}
        aria-label={t('admin.orders.export.range')}
      />
      <Button icon={<FileExcelOutlined />} loading={loading} onClick={() => void download()}>
        {t('admin.orders.export.button')}
      </Button>
    </div>
  );
}

function AdminOrderDetail({ code }: { code: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  // Ghi chú khi đổi trạng thái (vd: mã vận đơn) — với thao tác huỷ thì là lý do huỷ
  const [note, setNote] = useState('');
  const queryKey = ['admin', 'order', code];
  const {
    data: order,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({ queryKey, queryFn: () => adminService.order(code) });

  const updateStatus = useMutation({
    mutationFn: (status: OrderStatus) => adminService.updateOrderStatus(code, status, note.trim()),
    onSuccess: (updated) => {
      setNote('');
      queryClient.setQueryData(queryKey, updated);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void message.success(t('admin.orders.statusUpdated'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const nextStatuses = NEXT_STATUSES[order.status];
  const forward = nextStatuses.filter((s) => s !== 'CANCELLED');
  const canCancel = nextStatuses.includes('CANCELLED');

  return (
    <OrderDetailView
      order={order}
      adminView
      actions={
        nextStatuses.length === 0 ? (
          <Alert type="info" showIcon title={t('admin.orders.finalStatus')} className="w-full" />
        ) : (
          <>
            {forward.length > 0 && (
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                allowClear
                placeholder={t('admin.orders.note')}
                aria-label={t('admin.orders.note')}
                className="min-w-56 flex-1"
              />
            )}
            {canCancel && (
              <Popconfirm
                title={t('orders.cancelConfirm')}
                description={
                  <Input.TextArea
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('admin.orders.cancelReason')}
                    className="mt-2 w-64"
                  />
                }
                onConfirm={() => updateStatus.mutateAsync('CANCELLED').catch(() => undefined)}
                okButtonProps={{ danger: true }}
                okText={t('admin.orders.cancelOrder')}
                cancelText={t('common.actions.back')}
              >
                <Button danger loading={updateStatus.isPending && updateStatus.variables === 'CANCELLED'}>
                  {t('admin.orders.cancelOrder')}
                </Button>
              </Popconfirm>
            )}
            {forward.map((status) => (
              <Button
                key={status}
                type="primary"
                loading={updateStatus.isPending && updateStatus.variables === status}
                onClick={() => updateStatus.mutate(status)}
              >
                {t('admin.orders.moveTo', { status: t(`orders.status.${status}`) })}
              </Button>
            ))}
          </>
        )
      }
    />
  );
}
