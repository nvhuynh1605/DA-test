import type { ReactNode } from 'react';
import { CopyOutlined } from '@ant-design/icons';
import { Alert, App, Button, Descriptions, Steps, type DescriptionsProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ORDER_FLOW } from '../../lib/order-status';
import { ROUTES } from '../../routes';
import type { Order } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { OrderStatusTag } from './OrderStatusTag';

/**
 * Nội dung chi tiết 1 đơn hàng — dùng chung cho trang của khách và ngăn kéo (drawer) ở trang quản trị.
 * `actions`: các nút thao tác (huỷ đơn, đổi trạng thái...) do nơi dùng truyền vào.
 */
export function OrderDetailView({
  order,
  actions,
  showCustomer,
}: {
  order: Order;
  actions?: ReactNode;
  showCustomer?: boolean;
}) {
  const { t, i18n } = useTranslation();

  const infoItems: DescriptionsProps['items'] = [
    ...(showCustomer
      ? [
          {
            key: 'customer',
            label: t('admin.orders.customer'),
            children: `${order.customer.fullName} · ${order.customer.email}`,
          },
        ]
      : []),
    {
      key: 'shipping',
      label: t('orders.shippingTo'),
      children: (
        <>
          <p className="font-medium">
            {order.shipping.recipientName} · {order.shipping.phone}
          </p>
          <p>{order.shipping.address}</p>
        </>
      ),
    },
    ...(order.shipping.note ? [{ key: 'note', label: t('orders.note'), children: order.shipping.note }] : []),
    { key: 'payment', label: t('orders.paymentMethod'), children: t(`orders.payment.${order.paymentMethod}`) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            {t('orders.placedAt', { date: formatDateTime(order.createdAt, i18n.language) })}
          </p>
          <p className="text-lg font-semibold text-slate-900">
            {t('orders.code')} #{order.code}
          </p>
        </div>
        <OrderStatusTag status={order.status} />
      </div>

      {order.status === 'CANCELLED' ? (
        <Alert
          type="warning"
          showIcon
          title={t('orders.status.CANCELLED')}
          description={order.cancelReason ? t('orders.cancelReason', { reason: order.cancelReason }) : undefined}
        />
      ) : (
        <Steps
          size="small"
          current={ORDER_FLOW.indexOf(order.status)}
          items={ORDER_FLOW.map((status) => ({ title: t(`orders.status.${status}`) }))}
        />
      )}

      {order.bankTransfer && <BankTransferBox info={order.bankTransfer} />}

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white">
        {order.items.map((item) => (
          <li key={`${item.productSlug}-${item.productId}`} className="flex items-center gap-4 p-4">
            <ProductImage
              name={item.productName}
              imageUrl={item.imageUrl}
              placeholder={item.placeholder}
              className="h-16 w-16"
            />
            <div className="min-w-0 flex-1">
              {item.productId ? (
                <Link
                  to={ROUTES.product(item.productSlug)}
                  className="line-clamp-2 font-medium text-slate-800 hover:text-brand-600"
                >
                  {item.productName}
                </Link>
              ) : (
                <span className="line-clamp-2 font-medium text-slate-800">{item.productName}</span>
              )}
              <p className="text-sm text-slate-500">
                {formatPrice(item.unitPrice)} × {item.quantity}
              </p>
            </div>
            <p className="font-semibold text-slate-900">{formatPrice(item.lineTotal)}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 md:grid-cols-2">
        <Descriptions column={1} size="small" bordered items={infoItems} />

        <OrderTotals
          subtotal={order.subtotal}
          shippingFee={order.shippingFee}
          discount={order.discount}
          total={order.total}
          couponCode={order.couponCode}
        />
      </div>

      {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
    </div>
  );
}

type OrderTotalsProps = {
  subtotal: number;
  shippingFee?: number | null;
  discount?: number;
  total: number;
  couponCode?: string | null;
};

/** Bảng tạm tính / phí ship / giảm giá / tổng cộng (dùng ở giỏ hàng, thanh toán, chi tiết đơn) */
export function OrderTotals({ subtotal, shippingFee, discount = 0, total, couponCode }: OrderTotalsProps) {
  const { t } = useTranslation();
  return (
    <dl className="space-y-2 rounded-2xl bg-slate-50 p-4 text-slate-600">
      <div className="flex justify-between">
        <dt>{t('cart.subtotal')}</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>{t('cart.shippingFee')}</dt>
        <dd>
          {shippingFee === undefined || shippingFee === null ? (
            t('cart.shippingAtCheckout')
          ) : shippingFee === 0 ? (
            <span className="font-medium text-emerald-600">{t('common.free')}</span>
          ) : (
            formatPrice(shippingFee)
          )}
        </dd>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-600">
          <dt>
            {t('checkout.discount')} {couponCode && <span className="font-mono text-xs">({couponCode})</span>}
          </dt>
          <dd>-{formatPrice(discount)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
        <dt className="font-semibold text-slate-900">{t('checkout.total')}</dt>
        <dd className="text-xl font-bold text-brand-600">{formatPrice(total)}</dd>
      </div>
    </dl>
  );
}

function BankTransferBox({ info }: { info: NonNullable<Order['bankTransfer']> }) {
  const { t } = useTranslation();
  const { message } = App.useApp();

  const copy = (value: string) => {
    void navigator.clipboard.writeText(value).then(() => message.success(t('common.copied')));
  };

  const rows = [
    { label: t('orders.bank.bankName'), value: info.bankName },
    { label: t('orders.bank.accountNumber'), value: info.accountNumber, copyable: true },
    { label: t('orders.bank.accountName'), value: info.accountName },
    { label: t('orders.bank.amount'), value: formatPrice(info.amount), copyable: true, raw: String(info.amount) },
    { label: t('orders.bank.content'), value: info.transferContent, copyable: true },
  ];

  return (
    <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
      <p className="mb-3 font-semibold text-brand-800">{t('orders.bank.title')}</p>
      <dl className="space-y-1 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <dt className="text-slate-600">{row.label}</dt>
            <dd className="flex items-center gap-1 font-medium text-slate-900">
              {row.value}
              {row.copyable && (
                <Button
                  type="text"
                  size="small"
                  icon={<CopyOutlined />}
                  aria-label={`${t('common.actions.copy')} ${row.label}`}
                  onClick={() => copy(row.raw ?? row.value)}
                />
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-brand-700">{t('orders.bank.note')}</p>
    </div>
  );
}
