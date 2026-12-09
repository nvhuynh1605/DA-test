import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button, Empty, Pagination, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { OrderStatusTag } from '../components/order/OrderStatusTag';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductImage } from '../components/ui/ProductImage';
import { formatDateTime, formatPrice } from '../lib/format';
import { queryKeys } from '../lib/query';
import { ROUTES } from '../routes';
import { orderService } from '../services/orders';

const PAGE_SIZE = 10;

export function OrdersPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.orders(page),
    queryFn: () => orderService.list(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  return (
    <PageContainer title={t('orders.title')} className="max-w-4xl">
      {isPending ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : data.items.length === 0 ? (
        <Empty description={t('orders.empty')} className="py-16">
          <Link to={ROUTES.products}>
            <Button type="primary">{t('common.actions.shopNow')}</Button>
          </Link>
        </Empty>
      ) : (
        <>
          <ul className="space-y-4">
            {data.items.map((order) => (
              <li key={order.code}>
                <Link
                  to={ROUTES.order(order.code)}
                  className="block rounded-2xl border border-slate-100 bg-white p-4 transition hover:border-brand-200 hover:shadow-md sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-slate-900">#{order.code}</span>
                      <span className="ml-3 text-sm text-slate-500">
                        {formatDateTime(order.createdAt, i18n.language)}
                      </span>
                    </div>
                    <OrderStatusTag status={order.status} />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-2">
                      {order.previewItems.map((item) => (
                        <ProductImage
                          key={`${item.productSlug}-${item.productId}`}
                          name={item.productName}
                          imageUrl={item.imageUrl}
                          placeholder={item.placeholder}
                          className="h-12 w-12"
                          emojiClassName="text-2xl"
                        />
                      ))}
                      <span className="ml-2 truncate text-sm text-slate-600">
                        {order.previewItems[0]?.productName}
                        {order.itemCount > 1 && ` · ${t('orders.itemCount', { count: order.itemCount })}`}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs text-slate-500">{t('orders.total')}</p>
                      <p className="font-bold text-brand-600">{formatPrice(order.total)}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {data.totalPages > 1 && (
            <Pagination
              className="mt-8 flex justify-center"
              current={data.page}
              pageSize={PAGE_SIZE}
              total={data.totalItems}
              showSizeChanger={false}
              onChange={(next) => setParams(next > 1 ? { page: String(next) } : {})}
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
