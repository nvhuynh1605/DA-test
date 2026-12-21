import { DeleteOutlined, GiftOutlined, ShoppingOutlined, ThunderboltFilled } from '@ant-design/icons';
import { Alert, App, Button, Empty, InputNumber, Popconfirm, Progress, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { OrderTotals } from '../components/order/OrderDetailView';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductImage } from '../components/ui/ProductImage';
import { useAuth } from '../contexts/auth-context';
import { BoughtTogether } from '../components/product/BoughtTogether';
import { cartLineKey, useCart } from '../contexts/cart-context';
import { getErrorMessage } from '../lib/errors';
import { formatPrice } from '../lib/format';
import { ROUTES } from '../routes';
import type { CartLine } from '../types';

/** Khớp app.order.free-shipping-threshold ở backend (chỉ để hiển thị gợi ý; số tiền thật do server tính) */
const FREE_SHIPPING_THRESHOLD = 500_000;

export function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { items, totalQuantity, subtotal, bundleDiscount, bundles, isLoading, clear } = useCart();

  if (isLoading) {
    return (
      <PageContainer title={t('cart.title')}>
        <Skeleton active paragraph={{ rows: 6 }} />
      </PageContainer>
    );
  }

  if (items.length === 0) {
    return (
      <PageContainer title={t('cart.title')}>
        <Empty
          image={<ShoppingOutlined className="text-7xl text-brand-200" />}
          description={
            <>
              <p className="text-lg font-medium text-slate-700">{t('cart.empty')}</p>
              <p className="text-slate-500">{t('cart.emptyHint')}</p>
            </>
          }
          className="py-16"
        >
          <Link to={ROUTES.products}>
            <Button type="primary" size="large">
              {t('common.actions.continueShopping')}
            </Button>
          </Link>
        </Empty>
      </PageContainer>
    );
  }

  const hasUnavailable = items.some((item) => !item.available);
  // Miễn phí ship / mã giảm giá tính trên tiền hàng sau giảm mua kèm (khớp backend)
  const goods = subtotal - bundleDiscount;
  const remaining = FREE_SHIPPING_THRESHOLD - goods;

  const goToCheckout = () => {
    if (isAuthenticated) navigate(ROUTES.checkout);
    else navigate(ROUTES.login, { state: { from: ROUTES.checkout } });
  };

  return (
    <PageContainer
      title={
        <>
          {t('cart.title')}{' '}
          <span className="text-lg font-normal text-slate-500">({t('cart.itemCount', { count: totalQuantity })})</span>
        </>
      }
      extra={
        <Popconfirm title={t('cart.clearConfirm')} onConfirm={() => void clear()} okButtonProps={{ danger: true }}>
          <Button type="text" danger icon={<DeleteOutlined />}>
            {t('cart.clearAll')}
          </Button>
        </Popconfirm>
      }
    >
      <div className="grid gap-8 lg:grid-cols-3">
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white lg:col-span-2">
          {items.map((item) => (
            <CartRow key={cartLineKey(item)} item={item} />
          ))}
        </ul>

        <aside className="h-fit space-y-4 rounded-2xl border border-slate-100 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-slate-900">{t('cart.summary')}</h2>

          <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
            {remaining > 0
              ? t('cart.freeShippingHint', { value: formatPrice(remaining) })
              : t('cart.freeShippingReached')}
            <Progress
              percent={Math.min(100, Math.round((goods / FREE_SHIPPING_THRESHOLD) * 100))}
              showInfo={false}
              size="small"
            />
          </div>

          <OrderTotals
            subtotal={subtotal}
            bundleDiscount={bundleDiscount}
            bundles={bundles}
            shippingFee={null}
            total={goods}
          />

          {hasUnavailable && <Alert type="warning" showIcon title={t('cart.fixUnavailable')} />}

          <Button type="primary" size="large" block disabled={hasUnavailable} onClick={goToCheckout}>
            {isAuthenticated ? t('cart.checkout') : t('cart.loginToCheckout')}
          </Button>
          <Link to={ROUTES.products} className="block text-center font-medium text-brand-600 hover:text-brand-700">
            {t('common.actions.continueShopping')}
          </Link>
        </aside>
      </div>
      <BoughtTogether productIds={items.map((item) => item.product.id)} title={t('cart.boughtTogether')} />
    </PageContainer>
  );
}

function CartRow({ item }: { item: CartLine }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { updateQuantity, removeItem } = useCart();
  const { product, variant } = item;
  const label = variant ? `${product.name} (${variant.name})` : product.name;
  const max = Math.max(1, Math.min(item.stock ?? 99, 99));

  const run = async (action: () => Promise<void>, success?: string) => {
    try {
      await action();
      if (success) void message.success(success);
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  };

  return (
    <li className="flex gap-4 p-4">
      <Link to={ROUTES.product(product.slug)}>
        <ProductImage
          name={product.name}
          imageUrl={variant?.imageUrl ?? product.imageUrl}
          placeholder={product.placeholder}
          className="h-20 w-20 sm:h-24 sm:w-24"
          emojiClassName="text-4xl"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link
            to={ROUTES.product(product.slug)}
            className="line-clamp-2 font-medium text-slate-800 hover:text-brand-600"
          >
            {product.name}
          </Link>
          {variant && (
            <p className="text-sm text-slate-600">
              {t('product.variant')}: <span className="font-medium">{variant.name}</span>
            </p>
          )}
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500">
            {t('cart.unitPrice')}:{' '}
            {item.flashSale ? (
              <>
                <span className="font-medium text-red-600">{formatPrice(item.unitPrice)}</span>
                {item.regularPrice != null && item.regularPrice > item.unitPrice && (
                  <span className="line-through">{formatPrice(item.regularPrice)}</span>
                )}
                <Tag color="volcano" icon={<ThunderboltFilled />} className="m-0">
                  {t('flashSale.badge')}
                </Tag>
              </>
            ) : (
              formatPrice(item.unitPrice ?? product.price)
            )}
          </p>
          {item.flashSale === false && item.available && product.flashSale && (
            <p className="text-xs text-orange-600">{t('flashSale.cartRegular')}</p>
          )}
          {(item.bundleDiscount ?? 0) > 0 && (
            <p className="flex items-center gap-1 text-xs font-medium text-emerald-600">
              <GiftOutlined aria-hidden />
              {t('bundles.lineDiscount', { value: formatPrice(item.bundleDiscount!) })}
            </p>
          )}
          {!item.available && <p className="text-sm font-medium text-red-500">{t('cart.unavailable')}</p>}
          {item.stock !== undefined && item.stock <= 10 && item.stock > 0 && (
            <p className="text-xs text-amber-600">{t('cart.stockLeft', { count: item.stock })}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <InputNumber
            min={1}
            max={max}
            value={item.quantity}
            onChange={(value) => value && value !== item.quantity && void run(() => updateQuantity(item, value))}
            aria-label={`${t('product.quantity')}: ${label}`}
            className="w-20"
          />
          <p className="w-28 text-right font-semibold text-slate-900">{formatPrice(item.lineTotal)}</p>
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            aria-label={`${t('common.actions.delete')}: ${label}`}
            onClick={() => void run(() => removeItem(item), t('cart.removed', { name: label }))}
          />
        </div>
      </div>
    </li>
  );
}
