import type { ReactNode } from 'react';
import { Descriptions, Image, Timeline, type DescriptionsProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { mediaUrl } from '../../lib/api';
import { formatDateTime, formatPrice } from '../../lib/format';
import type { ReturnRequest } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { ReturnStatusTag } from './ReturnStatusTag';

/**
 * Chi tiết 1 yêu cầu đổi trả — dùng chung cho trang đơn hàng của khách và ngăn kéo ở trang quản trị.
 * `adminView`: hiện khách hàng, tên người thao tác trong lịch sử.
 */
export function ReturnRequestView({
  request,
  actions,
  adminView,
}: {
  request: ReturnRequest;
  actions?: ReactNode;
  adminView?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const isRefund = request.type === 'REFUND';

  const info: DescriptionsProps['items'] = [
    ...(adminView
      ? [
          {
            key: 'customer',
            label: t('returns.customer'),
            children: `${request.customer.fullName} · ${request.customer.email}`,
          },
          { key: 'order', label: t('returns.order'), children: `#${request.orderCode}` },
        ]
      : []),
    { key: 'type', label: t('returns.type.label'), children: t(`returns.type.${request.type}`) },
    { key: 'reason', label: t('returns.reason.label'), children: t(`returns.reason.${request.reason}`) },
    ...(request.description
      ? [{ key: 'description', label: t('returns.description'), children: request.description }]
      : []),
    ...(isRefund
      ? [
          {
            key: 'refund',
            label: request.refundAmount != null ? t('returns.refunded') : t('returns.maxRefund'),
            children: (
              <span className="font-semibold text-brand-600">
                {formatPrice(request.refundAmount ?? request.maxRefund)}
              </span>
            ),
          },
        ]
      : []),
    ...(request.bankAccount
      ? [
          {
            key: 'bank',
            label: t('returns.bank.label'),
            children: `${request.bankAccount.bankName} · ${request.bankAccount.accountNumber} · ${request.bankAccount.accountHolder}`,
          },
        ]
      : []),
    ...(request.pointsReturned > 0 || request.pointsClawed > 0
      ? [
          {
            key: 'points',
            label: t('returns.points'),
            children: t('returns.pointsDetail', { returned: request.pointsReturned, clawed: request.pointsClawed }),
          },
        ]
      : []),
    ...(adminView && request.status === 'COMPLETED'
      ? [{ key: 'restock', label: t('returns.restock'), children: request.restocked ? '✓' : '—' }]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">
            {t('returns.code')} #{request.code}
          </p>
          <p className="text-sm text-slate-500">{formatDateTime(request.createdAt, i18n.language)}</p>
        </div>
        <ReturnStatusTag status={request.status} />
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
        {request.items.map((item) => (
          <li key={item.orderItemId} className="flex items-center gap-3 p-3">
            <ProductImage
              name={item.productName}
              imageUrl={item.imageUrl}
              placeholder={item.placeholder}
              className="h-12 w-12"
              emojiClassName="text-2xl"
            />
            <div className="min-w-0 flex-1 text-sm">
              <p className="line-clamp-1 font-medium text-slate-800">{item.productName}</p>
              {item.variantName && <p className="text-slate-500">{item.variantName}</p>}
              {item.exchangeVariantName && (
                <p className="text-brand-600">{t('returns.exchangeTo', { name: item.exchangeVariantName })}</p>
              )}
            </div>
            <span className="text-sm text-slate-600">
              {formatPrice(item.unitPrice)} × {item.quantity}
            </span>
          </li>
        ))}
      </ul>

      <Descriptions column={1} size="small" bordered items={info} />

      {request.images.length > 0 && (
        <Image.PreviewGroup>
          <div className="flex flex-wrap gap-2">
            {request.images.map((url, index) => (
              <Image
                key={url}
                src={mediaUrl(url)}
                alt={t('returns.imageAlt', { index: index + 1 })}
                width={72}
                height={72}
                className="rounded-lg object-cover"
              />
            ))}
          </div>
        </Image.PreviewGroup>
      )}

      <Timeline
        items={request.history.map((event, index) => ({
          key: `${event.status}-${index}`,
          color: event.status === 'REJECTED' ? 'red' : event.status === 'COMPLETED' ? 'green' : 'blue',
          content: (
            <div className="text-sm">
              <p className="font-medium text-slate-800">{t(`returns.status.${event.status}`)}</p>
              <p className="text-slate-500">
                {formatDateTime(event.at, i18n.language)}
                {event.actorName && ` · ${event.actorName}`}
              </p>
              {event.note && <p className="text-slate-600">{event.note}</p>}
            </div>
          ),
        }))}
      />

      {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
    </div>
  );
}
