import { ShoppingCartOutlined, StarFilled } from '@ant-design/icons';
import { App, Button, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { useCart } from '../../contexts/cart-context';
import { discountPercent, formatPrice } from '../../lib/format';
import type { Product } from '../../types';

export function ProductCard({ product }: { product: Product }) {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { addItem } = useCart();
  const discount = discountPercent(product.price, product.originalPrice);

  const handleAdd = () => {
    addItem(product);
    void message.success(t('common.addedToCart', { name: product.name }));
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-100">
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-brand-50 to-brand-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden
            className="flex h-full w-full items-center justify-center text-7xl transition duration-500 group-hover:scale-110"
          >
            {product.placeholder}
          </span>
        )}

        <div className="absolute top-3 left-3 flex flex-col gap-1">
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
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="mb-2 line-clamp-2 min-h-12 font-medium text-slate-800">{product.name}</h3>

        <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
          <span className="flex items-center gap-1 text-amber-500">
            <StarFilled /> {product.rating.toFixed(1)}
          </span>
          <span aria-hidden>·</span>
          <span>{t('common.soldCount', { value: product.soldCount.toLocaleString(i18n.language) })}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="text-lg font-bold text-brand-600">{formatPrice(product.price)}</p>
            {product.originalPrice && (
              <p className="text-sm text-slate-400 line-through">{formatPrice(product.originalPrice)}</p>
            )}
          </div>
          <Button
            type="primary"
            shape="circle"
            size="large"
            icon={<ShoppingCartOutlined />}
            onClick={handleAdd}
            aria-label={`${t('common.actions.addToCart')}: ${product.name}`}
          />
        </div>
      </div>
    </article>
  );
}
