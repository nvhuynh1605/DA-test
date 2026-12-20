import type { ReactNode } from 'react';
import { ClockCircleOutlined, CopyOutlined, GiftOutlined, StarOutlined, ThunderboltFilled } from '@ant-design/icons';
import { Alert, App, Button, Descriptions, QRCode, Steps, Tag, Timeline, type DescriptionsProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ORDER_FLOW } from '../../lib/order-status';
import { ROUTES } from '../../routes';
import type { AppliedBundle, Order, OrderStatus } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { OrderStatusTag } from './OrderStatusTag';

/**
 * Nội dung chi tiết 1 đơn hàng — dùng chung cho trang của khách và ngăn kéo (drawer) ở trang quản trị.
 * `actions`: các nút thao tác (huỷ đơn, đổi trạng thái...) do nơi dùng truyền vào.
 * `adminView`: trang quản trị — hiện khách hàng và tên người thao tác trong lịch sử; ẩn nút đánh giá.
 */
export function OrderDetailView({
  order,
  actions,
  adminView,
}: {
  order: Order;
  actions?: ReactNode;
  adminView?: boolean;
}) {
  const { t, i18n } = useTranslation();

  const infoItems: DescriptionsProps['items'] = [
    ...(adminView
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

  // Thời điểm đạt tới mỗi trạng thái (lấy mốc gần nhất nếu có nhiều)
  const reachedAt = new Map(order.history.map((event) => [event.status, event.at]));
  const canReview = !adminView && order.status === 'DELIVERED';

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
          items={ORDER_FLOW.map((status) => {
            const at = reachedAt.get(status);
            return {
              title: t(`orders.status.${status}`),
              content: at ? formatDateTime(at, i18n.language) : undefined,
            };
          })}
        />
      )}

      {order.bankTransfer && <BankTransferBox info={order.bankTransfer} />}

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white">
        {order.items.map((item) => (
          <li key={item.id ?? `${item.productSlug}-${item.variantId}`} className="flex items-center gap-4 p-4">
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
              {item.variantName && (
                <p className="text-sm text-slate-600">
                  {t('product.variant')}: {item.variantName}
                </p>
              )}
              <p className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                {formatPrice(item.unitPrice)} × {item.quantity}
                {item.flashSale && (
                  <Tag color="volcano" icon={<ThunderboltFilled />} className="m-0">
                    {t('flashSale.badge')}
                  </Tag>
                )}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <p className="font-semibold text-slate-900">{formatPrice(item.lineTotal)}</p>
              {canReview && item.productId && (
                <Link to={`${ROUTES.product(item.productSlug)}#reviews`}>
                  <Button size="small" icon={<StarOutlined />}>
                    {t('orders.rateProduct')}
                  </Button>
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 md:grid-cols-2">
        <Descriptions column={1} size="small" bordered items={infoItems} />

        <OrderTotals
          subtotal={order.subtotal}
          bundleDiscount={order.bundleDiscount}
          shippingFee={order.shippingFee}
          discount={order.discount}
          total={order.total}
          couponCode={order.couponCode}
          pointsUsed={order.pointsUsed}
          pointsDiscount={order.pointsDiscount}
          pointsEarned={order.pointsEarned}
          pointsToEarn={order.pointsToEarn}
        />
      </div>

      <OrderHistory history={order.history} adminView={adminView} />

      {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
    </div>
  );
}

type OrderTotalsProps = {
  subtotal: number;
  /** Giảm giá mua kèm; bundles = các ưu đãi đã áp dụng (giỏ hàng / thanh toán) */
  bundleDiscount?: number;
  bundles?: AppliedBundle[];
  /** null/undefined => chưa tính được, hiện `shippingPendingLabel` (mặc định "Tính khi thanh toán") */
  shippingFee?: number | null;
  shippingPendingLabel?: string;
  /** Ghi chú nhỏ cạnh nhãn phí ship, vd vùng giao hàng "Nội tỉnh" */
  shippingHint?: string;
  discount?: number;
  total: number;
  couponCode?: string | null;
  /** Điểm thưởng đã dùng và số tiền giảm nhờ đó */
  pointsUsed?: number;
  pointsDiscount?: number;
  /** Điểm đã được cộng (đơn đã giao) / sẽ được cộng khi giao thành công */
  pointsEarned?: number;
  pointsToEarn?: number;
};

/** Bảng tạm tính / phí ship / giảm giá / tổng cộng (dùng ở giỏ hàng, thanh toán, chi tiết đơn) */
export function OrderTotals({
  subtotal,
  bundleDiscount = 0,
  bundles = [],
  shippingFee,
  shippingPendingLabel,
  shippingHint,
  discount = 0,
  total,
  couponCode,
  pointsUsed = 0,
  pointsDiscount = 0,
  pointsEarned = 0,
  pointsToEarn = 0,
}: OrderTotalsProps) {
  const { t } = useTranslation();
  return (
    <dl className="space-y-2 rounded-2xl bg-slate-50 p-4 text-slate-600">
      <div className="flex justify-between">
        <dt>{t('cart.subtotal')}</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      {bundleDiscount > 0 && (
        <div className="text-emerald-600">
          <div className="flex justify-between">
            <dt>{t('bundles.discountLine')}</dt>
            <dd>-{formatPrice(bundleDiscount)}</dd>
          </div>
          {bundles.length > 0 && (
            <ul className="mt-1 space-y-0.5 pl-3 text-xs text-emerald-700">
              {bundles.map((b) => (
                <li key={b.id} className="flex justify-between gap-2">
                  <span className="min-w-0 truncate">
                    {b.name}
                    {b.sets > 1 && ` × ${b.sets}`}
                  </span>
                  <span>-{formatPrice(b.discount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="flex justify-between">
        <dt>
          {t('cart.shippingFee')}
          {shippingHint && <span className="ml-1 text-xs text-slate-500">({shippingHint})</span>}
        </dt>
        <dd>
          {shippingFee === undefined || shippingFee === null ? (
            (shippingPendingLabel ?? t('cart.shippingAtCheckout'))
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
      {pointsUsed > 0 && (
        <div className="flex justify-between text-emerald-600">
          <dt>{t('points.usedLine', { count: pointsUsed })}</dt>
          <dd>-{formatPrice(pointsDiscount)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
        <dt className="font-semibold text-slate-900">{t('checkout.total')}</dt>
        <dd className="text-xl font-bold text-brand-600">{formatPrice(total)}</dd>
      </div>
      {(pointsEarned > 0 || pointsToEarn > 0) && (
        <div className="flex items-center justify-end gap-1 text-sm text-amber-600">
          <GiftOutlined aria-hidden />
          {pointsEarned > 0
            ? t('points.earnedLine', { count: pointsEarned })
            : t('points.toEarnLine', { count: pointsToEarn })}
        </div>
      )}
    </dl>
  );
}

function BankTransferBox({ info }: { info: NonNullable<Order['bankTransfer']> }) {
  const { t, i18n } = useTranslation();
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
    <div className="flex flex-col gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:flex-row sm:items-start">
      {info.qrPayload && (
        <figure className="flex flex-col items-center gap-2 self-center sm:self-start">
          <QRCode value={info.qrPayload} type="svg" errorLevel="M" size={168} bgColor="#ffffff" />
          <figcaption className="max-w-44 text-center text-xs text-slate-600">{t('orders.bank.qrHint')}</figcaption>
        </figure>
      )}
      <div className="min-w-0 flex-1">
        <p className="mb-3 font-semibold text-brand-800">
          {info.qrPayload ? t('orders.bank.qrTitle') : t('orders.bank.title')}
        </p>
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
        <p className="mt-3 text-sm text-brand-700">
          {info.autoConfirm && info.qrPayload ? t('orders.bank.autoNote') : t('orders.bank.note')}
        </p>
        {info.payBefore && (
          <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-amber-700">
            <ClockCircleOutlined className="mt-0.5" aria-hidden />
            {t('orders.bank.payBefore', { time: formatDateTime(info.payBefore, i18n.language) })}
          </p>
        )}
      </div>
    </div>
  );
}

const TIMELINE_COLOR: Record<OrderStatus, string> = {
  PENDING: 'gray',
  CONFIRMED: 'blue',
  SHIPPING: 'blue',
  DELIVERED: 'green',
  CANCELLED: 'red',
};

/** Lịch sử thay đổi trạng thái: ai đổi, lúc nào, ghi chú gì (mới nhất ở trên) */
function OrderHistory({ history, adminView }: { history: Order['history']; adminView?: boolean }) {
  const { t, i18n } = useTranslation();
  if (history.length === 0) return null;

  const items = [...history].reverse().map((event, index) => {
    const actor = adminView
      ? [t(`admin.orders.actor.${event.actorType}`), event.actorName].filter(Boolean).join(' · ')
      : t(`orders.history.actor.${event.actorType}`);
    return {
      key: `${event.status}-${index}`,
      color: TIMELINE_COLOR[event.status],
      content: (
        <div className="text-sm">
          <p className="font-medium text-slate-900">{t(`orders.status.${event.status}`)}</p>
          <p className="text-slate-500">
            {formatDateTime(event.at, i18n.language)} · {actor}
          </p>
          {event.note && <p className="mt-1 text-slate-700">“{event.note}”</p>}
        </div>
      ),
    };
  });

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-4">
      <h3 className="mb-4 font-semibold text-slate-900">{t('orders.history.title')}</h3>
      <Timeline items={items} />
    </section>
  );
}
