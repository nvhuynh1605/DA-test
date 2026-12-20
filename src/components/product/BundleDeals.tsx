import { Fragment, useState } from 'react';
import { GiftOutlined, PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Select, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { useCart } from '../../contexts/cart-context';
import { API_URL } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { formatDate, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/query';
import { ROUTES } from '../../routes';
import { catalogService } from '../../services/catalog';
import type { Bundle, BundleItem } from '../../types';
import { ProductImage } from '../ui/ProductImage';

/** Khối "Mua kèm giá tốt" ở trang chi tiết: ưu đãi mua kèm có sản phẩm đang xem, thêm cả bộ vào giỏ 1 lần */
export function BundleDeals({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: queryKeys.bundles(slug),
    queryFn: () => catalogService.bundles(slug),
    enabled: Boolean(API_URL),
  });
  if (!data || data.length === 0) return null;

  return (
    <section aria-labelledby="bundles-title" className="mt-12">
      <h2 id="bundles-title" className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900">
        <GiftOutlined className="text-brand-500" aria-hidden />
        {t('bundles.title')}
      </h2>
      <div className="space-y-4">
        {data.map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} currentSlug={slug} />
        ))}
      </div>
    </section>
  );
}

/** Giá 1 chiếc theo phân loại đã chọn (chưa chọn: giá thấp nhất của sản phẩm) */
function itemPrice(item: BundleItem, variantId: string | undefined) {
  return item.variants.find((v) => v.id === variantId)?.price ?? item.product.price;
}

/** Giá sau giảm của 1 bộ — cùng cách tính với backend (BundleCalculator) */
function bundleTotals(bundle: Bundle, prices: number[]) {
  const total = prices.reduce((sum, p) => sum + p, 0);
  const discount =
    bundle.discountType === 'PERCENT'
      ? prices.reduce((sum, p) => sum + Math.floor((p * bundle.discountValue) / 100), 0)
      : Math.min(bundle.discountValue, total);
  return { total, discount, bundlePrice: total - discount };
}

function BundleCard({ bundle, currentSlug }: { bundle: Bundle; currentSlug: string }) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const [pending, setPending] = useState(false);
  // Phân loại đã chọn theo sản phẩm; chỉ còn 1 phân loại có hàng => chọn sẵn
  const [selected, setSelected] = useState<Record<string, string | undefined>>(() =>
    Object.fromEntries(
      bundle.items.map((item) => {
        const inStock = item.variants.filter((v) => v.stock > 0);
        return [item.product.id, inStock.length === 1 ? inStock[0].id : undefined];
      }),
    ),
  );

  const prices = bundle.items.map((item) => itemPrice(item, selected[item.product.id]));
  const { total, discount, bundlePrice } = bundleTotals(bundle, prices);
  const soldOut = bundle.items.some((item) => item.stock <= 0);

  const addAll = async () => {
    const missing = bundle.items.find((item) => item.variants.length > 0 && !selected[item.product.id]);
    if (missing) {
      void message.warning(t('bundles.variantRequired', { name: missing.product.name }));
      return;
    }
    setPending(true);
    try {
      for (const item of bundle.items) {
        const variant = item.variants.find((v) => v.id === selected[item.product.id]) ?? null;
        await addItem(item.product, 1, variant);
      }
      void message.success(t('bundles.added'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setPending(false);
    }
  };

  return (
    <article
      aria-label={bundle.name}
      className="rounded-2xl border border-brand-100 bg-gradient-to-br from-white to-brand-50/60 p-5"
    >
      <header className="mb-4 flex flex-wrap items-center gap-2">
        <h3 className="m-0 text-base font-semibold text-slate-900">{bundle.name}</h3>
        <Tag color="green" className="m-0">
          {bundle.discountType === 'PERCENT'
            ? t('bundles.percentOff', { value: bundle.discountValue })
            : t('bundles.amountOff', { value: formatPrice(bundle.discountValue) })}
        </Tag>
        {bundle.endsAt && (
          <span className="text-xs text-slate-500">
            {t('bundles.until', { date: formatDate(bundle.endsAt, i18n.language) })}
          </span>
        )}
      </header>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <ul className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-stretch">
          {bundle.items.map((item, index) => {
            const current = item.product.slug === currentSlug;
            const price = prices[index];
            return (
              <Fragment key={item.product.id}>
                {index > 0 && (
                  <li aria-hidden className="flex items-center justify-center text-slate-400">
                    <PlusOutlined />
                  </li>
                )}
                <li className="flex min-w-0 flex-1 gap-3 rounded-xl border border-slate-100 bg-white p-3 sm:flex-col">
                  <ProductImage
                    name={item.product.name}
                    imageUrl={item.product.imageUrl}
                    placeholder={item.product.placeholder}
                    className="h-16 w-16 sm:h-24 sm:w-full"
                    emojiClassName="text-3xl"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    {current ? (
                      <span className="line-clamp-2 text-sm font-medium text-slate-800">
                        <Tag color="blue" className="mr-1">
                          {t('bundles.thisProduct')}
                        </Tag>
                        {item.product.name}
                      </span>
                    ) : (
                      <Link
                        to={ROUTES.product(item.product.slug)}
                        className="line-clamp-2 text-sm font-medium text-slate-800 hover:text-brand-600"
                      >
                        {item.product.name}
                      </Link>
                    )}
                    <span className="text-sm font-semibold text-slate-900">{formatPrice(price)}</span>
                    {item.variants.length > 0 && (
                      <Select
                        size="small"
                        className="w-full"
                        placeholder={t('bundles.chooseVariant', { name: item.options.join(' / ') })}
                        aria-label={`${t('bundles.chooseVariant', { name: item.options.join(' / ') })}: ${item.product.name}`}
                        value={selected[item.product.id]}
                        onChange={(id: string) => setSelected((s) => ({ ...s, [item.product.id]: id }))}
                        options={item.variants.map((v) => ({
                          value: v.id,
                          disabled: v.stock <= 0,
                          label: v.stock > 0 ? v.name : `${v.name} · ${t('bundles.outOfStock')}`,
                        }))}
                      />
                    )}
                    {item.stock <= 0 && (
                      <span className="text-xs font-medium text-red-500">{t('bundles.outOfStock')}</span>
                    )}
                  </div>
                </li>
              </Fragment>
            );
          })}
        </ul>

        <div className="flex shrink-0 flex-col gap-2 lg:w-60">
          <p className="m-0 text-sm text-slate-500">{t('bundles.total')}</p>
          <p className="m-0 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold text-brand-600">{formatPrice(bundlePrice)}</span>
            {discount > 0 && <span className="text-sm text-slate-400 line-through">{formatPrice(total)}</span>}
          </p>
          {discount > 0 && (
            <p className="m-0 text-sm font-medium text-emerald-600">
              {t('bundles.save', { value: formatPrice(discount) })}
            </p>
          )}
          <Button type="primary" size="large" loading={pending} disabled={soldOut} onClick={() => void addAll()}>
            {t('bundles.addAll')}
          </Button>
          {!isAuthenticated && <p className="m-0 text-xs text-slate-500">{t('bundles.guestHint')}</p>}
        </div>
      </div>
    </article>
  );
}
