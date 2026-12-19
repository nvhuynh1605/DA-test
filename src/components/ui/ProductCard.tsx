import { ShoppingCartOutlined, ThunderboltFilled } from '@ant-design/icons';
import { Button, Tag } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAddToCart } from '../../hooks/useAddToCart';
import { mediaUrl } from '../../lib/api';
import { discountPercent, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import type { Product } from '../../types';
import { WishlistButton } from '../product/WishlistButton';
import { RatingSummary } from './RatingSummary';

/** @param footer nội dung thêm ở cuối thẻ (vd: thanh "đã bán" của flash sale) */
export function ProductCard({ product, footer }: { product: Product; footer?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { add, pending } = useAddToCart();
  const discount = discountPercent(product.price, product.originalPrice);
  const detailUrl = ROUTES.product(product.slug);
  const onFlashSale = product.flashSale != null && !product.flashSale.soldOut;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-100">
      <Link
        to={detailUrl}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-square overflow-hidden bg-gradient-to-br from-brand-50 to-brand-100"
      >
        {product.imageUrl ? (
          <img
            src={mediaUrl(product.imageUrl)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-7xl transition duration-500 group-hover:scale-110">
            {product.placeholder}
          </span>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {onFlashSale && (
            <Tag color="volcano" icon={<ThunderboltFilled />} className="m-0 font-semibold">
              {t('flashSale.badge')}
            </Tag>
          )}
          {discount > 0 && (
            <Tag color="red" className="m-0 font-semibold">
              -{discount}%
            </Tag>
          )}
          {product.isNew && (
            <Tag color="cyan" className="m-0 font-semibold">
              NEW
            </Tag>
          )}
        </div>
      </Link>
      <div className="absolute top-3 right-3">
        <WishlistButton product={product} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="mb-2 line-clamp-2 min-h-12 font-medium text-slate-800">
          <Link to={detailUrl} className="text-inherit hover:text-brand-600">
            {product.name}
          </Link>
        </h3>

        <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
          <RatingSummary product={product} />
          <span aria-hidden>·</span>
          <span>{t('common.soldCount', { value: product.soldCount.toLocaleString(i18n.language) })}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="text-lg font-bold text-brand-600">
              {product.hasVariants
                ? t('product.priceFrom', { value: formatPrice(product.price) })
                : formatPrice(product.price)}
            </p>
            {product.originalPrice && discount > 0 && (
              <p className="text-sm text-slate-400 line-through">{formatPrice(product.originalPrice)}</p>
            )}
          </div>
          <Button
            type="primary"
            shape="circle"
            size="large"
            icon={<ShoppingCartOutlined />}
            loading={pending}
            // Sản phẩm có biến thể: mở trang chi tiết để chọn màu / size
            onClick={() => (product.hasVariants ? navigate(detailUrl) : void add(product))}
            aria-label={`${product.hasVariants ? t('product.chooseOptions') : t('common.actions.addToCart')}: ${product.name}`}
          />
        </div>
        {footer && <div className="mt-3">{footer}</div>}
      </div>
    </article>
  );
}
