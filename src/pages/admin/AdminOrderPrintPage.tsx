import { useEffect, useRef } from 'react';
import { PrinterOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { LoadError } from '../../components/ui/LoadError';
import { Logo } from '../../components/ui/Logo';
import { formatDateTime, formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';

/**
 * Hoá đơn / phiếu giao hàng để in (mở ở tab mới từ trang Đơn hàng).
 * Tự mở hộp thoại in khi tải xong; các nút bấm bị ẩn khi in.
 */
export function AdminOrderPrintPage() {
  const { code = '' } = useParams();
  const { t, i18n } = useTranslation();
  const {
    data: order,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin', 'order', code],
    queryFn: () => adminService.order(code),
  });

  const printed = useRef(false);
  useEffect(() => {
    if (!order || printed.current) return;
    printed.current = true;
    document.title = `${t('admin.orders.invoice.title')} #${order.code}`;
    const timer = setTimeout(() => window.print(), 300); // chờ font / ảnh logo hiển thị xong
    return () => clearTimeout(timer);
  }, [order, t]);

  if (isPending) return <Skeleton active className="mx-auto max-w-3xl p-8" paragraph={{ rows: 12 }} />;
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const rows: [string, string][] = [
    [t('cart.subtotal'), formatPrice(order.subtotal)],
    ...(order.bundleDiscount
      ? [[t('bundles.discountLine'), `-${formatPrice(order.bundleDiscount)}`] as [string, string]]
      : []),
    [t('cart.shippingFee'), order.shippingFee === 0 ? t('common.free') : formatPrice(order.shippingFee)],
  ];
  if (order.discount > 0) {
    rows.push([
      `${t('checkout.discount')}${order.couponCode ? ` (${order.couponCode})` : ''}`,
      `-${formatPrice(order.discount)}`,
    ]);
  }
  if (order.pointsUsed) {
    rows.push([t('points.usedLine', { count: order.pointsUsed }), `-${formatPrice(order.pointsDiscount ?? 0)}`]);
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-3xl justify-end gap-2 px-4 print:hidden">
        <Button onClick={() => window.close()}>{t('admin.orders.invoice.close')}</Button>
        <Button type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>
          {t('admin.orders.print')}
        </Button>
      </div>

      <article className="mx-auto max-w-3xl bg-white p-8 text-sm text-slate-800 shadow print:max-w-none print:p-0 print:shadow-none">
        <header className="mb-6 flex items-start justify-between gap-6 border-b border-slate-200 pb-4">
          <div>
            <Logo />
            <p className="mt-2 text-slate-500">{t('footer.address')}</p>
          </div>
          <div className="text-right">
            <h1 className="text-xl font-bold uppercase">{t('admin.orders.invoice.title')}</h1>
            <p className="font-mono text-base">#{order.code}</p>
            <p className="text-slate-500">{formatDateTime(order.createdAt, i18n.language)}</p>
          </div>
        </header>

        <section className="mb-6 grid grid-cols-2 gap-6">
          <div>
            <h2 className="mb-1 font-semibold text-slate-500 uppercase">{t('admin.orders.invoice.shipTo')}</h2>
            <p className="font-medium">{order.shipping.recipientName}</p>
            <p>{order.shipping.phone}</p>
            <p>{order.shipping.address}</p>
            {order.shipping.note && <p className="mt-1 text-slate-500 italic">{order.shipping.note}</p>}
          </div>
          <div>
            <h2 className="mb-1 font-semibold text-slate-500 uppercase">{t('admin.orders.invoice.payment')}</h2>
            <p>{t(`orders.payment.${order.paymentMethod}`)}</p>
            <p>{t(`orders.status.${order.status}`)}</p>
            <p className="mt-1 text-slate-500">
              {order.customer.fullName} · {order.customer.email}
            </p>
          </div>
        </section>

        <table className="mb-6 w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-300 text-left">
              <th className="py-2">#</th>
              <th className="py-2">{t('admin.orders.invoice.product')}</th>
              <th className="py-2 text-right">{t('admin.orders.invoice.unitPrice')}</th>
              <th className="py-2 text-right">{t('admin.orders.invoice.quantity')}</th>
              <th className="py-2 text-right">{t('admin.orders.invoice.amount')}</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, index) => (
              <tr key={`${item.productName}-${index}`} className="border-b border-slate-200">
                <td className="py-2 align-top">{index + 1}</td>
                <td className="py-2 align-top">
                  {item.productName}
                  {item.variantName && <span className="block text-xs text-slate-500">{item.variantName}</span>}
                </td>
                <td className="py-2 text-right align-top">{formatPrice(item.unitPrice)}</td>
                <td className="py-2 text-right align-top">{item.quantity}</td>
                <td className="py-2 text-right align-top">{formatPrice(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto w-72 space-y-1">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <dt className="text-slate-500">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold">
            <dt>{t('checkout.total')}</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>

        <footer className="mt-10 grid grid-cols-2 gap-6 text-center text-slate-500">
          <p>
            {t('admin.orders.invoice.receiver')}
            <br />
            <span className="text-xs">{t('admin.orders.invoice.signHint')}</span>
          </p>
          <p>
            {t('admin.orders.invoice.seller')}
            <br />
            <span className="text-xs">{t('admin.orders.invoice.signHint')}</span>
          </p>
        </footer>
        <p className="mt-16 text-center text-xs text-slate-400">{t('admin.orders.invoice.thanks')}</p>
      </article>
    </div>
  );
}
