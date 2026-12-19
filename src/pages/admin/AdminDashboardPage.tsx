import { useQuery } from '@tanstack/react-query';
import { Card, Empty, Skeleton, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { OrderStatusTag } from '../../components/order/OrderStatusTag';
import { LoadError } from '../../components/ui/LoadError';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ORDER_STATUS_COLOR } from '../../lib/order-status';
import { ROUTES } from '../../routes';
import { adminService } from '../../services/admin';
import type { OrderStatus, OrderSummary } from '../../types';

const STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED'];

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminService.stats,
  });

  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const cards = [
    { label: t('admin.dashboard.revenue'), value: formatPrice(data.revenue), hint: t('admin.dashboard.revenueHint') },
    {
      label: t('admin.dashboard.orders'),
      value: data.totalOrders.toLocaleString(i18n.language),
      hint: t('admin.dashboard.pendingOrders', { count: data.ordersByStatus.PENDING }),
      to: `${ROUTES.adminOrders}?status=PENDING`,
    },
    {
      label: t('admin.dashboard.activeProducts'),
      value: data.activeProducts.toLocaleString(i18n.language),
      to: ROUTES.adminProducts,
    },
    { label: t('admin.dashboard.users'), value: data.totalUsers.toLocaleString(i18n.language), to: ROUTES.adminUsers },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.dashboard')}</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const content = (
            <Card className="h-full transition hover:shadow-md">
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{card.value}</p>
              {card.hint && <p className="mt-1 text-xs text-slate-500">{card.hint}</p>}
            </Card>
          );
          return card.to ? (
            <Link key={card.label} to={card.to}>
              {content}
            </Link>
          ) : (
            <div key={card.label}>{content}</div>
          );
        })}
      </div>

      <RevenueChart />

      <div className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <Card title={t('admin.dashboard.ordersByStatus')}>
          <ul className="space-y-3">
            {STATUSES.map((status) => {
              const count = data.ordersByStatus[status] ?? 0;
              const percent = data.totalOrders ? Math.round((count / data.totalOrders) * 100) : 0;
              return (
                <li key={status}>
                  <Link
                    to={`${ROUTES.adminOrders}?status=${status}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <Tag color={ORDER_STATUS_COLOR[status]} className="m-0 w-28 text-center">
                      {t(`orders.status.${status}`)}
                    </Tag>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-400" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="w-10 text-right font-semibold text-slate-700">{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card
          title={t('admin.dashboard.lowStock')}
          extra={<Link to={`${ROUTES.adminInventory}?low=1`}>{t('admin.dashboard.viewInventory')}</Link>}
        >
          {data.lowStock.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('admin.dashboard.lowStockEmpty')} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.lowStock.map((p, i) => (
                // Các phân loại của cùng 1 sản phẩm có chung id
                <li key={`${p.id}-${i}`} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate">
                    <span aria-hidden className="mr-2">
                      {p.placeholder}
                    </span>
                    {p.name}
                  </span>
                  <Tag color={p.stock === 0 ? 'red' : 'orange'} className="m-0">
                    {p.stock}
                  </Tag>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t('admin.dashboard.recentOrders')}>
          <Table<OrderSummary>
            size="small"
            rowKey="code"
            pagination={false}
            scroll={{ x: 'max-content' }}
            dataSource={data.recentOrders}
            columns={[
              {
                title: t('orders.code'),
                dataIndex: 'code',
                render: (code: string, row) => (
                  <Link to={`${ROUTES.adminOrders}?code=${code}`} className="font-medium">
                    {code}
                    <div className="text-xs font-normal text-slate-500">
                      {formatDateTime(row.createdAt, i18n.language)}
                    </div>
                  </Link>
                ),
              },
              {
                title: t('orders.total'),
                dataIndex: 'total',
                align: 'right',
                render: (v: number, row) => (
                  <>
                    <div className="mb-1 whitespace-nowrap">{formatPrice(v)}</div>
                    <OrderStatusTag status={row.status} />
                  </>
                ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
