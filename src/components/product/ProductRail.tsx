import { Skeleton } from 'antd';
import type { Product } from '../../types';
import { ProductCard } from '../ui/ProductCard';

type Props = {
  title: string;
  products: Product[] | undefined;
  loading?: boolean;
};

/** Một hàng sản phẩm có tiêu đề (sản phẩm liên quan, đã xem gần đây). Không có sản phẩm => ẩn */
export function ProductRail({ title, products, loading }: Props) {
  if (!loading && (!products || products.length === 0)) return null;
  return (
    <section className="mt-12" aria-label={title}>
      <h2 className="mb-4 text-xl font-bold text-slate-900">{title}</h2>
      {loading || !products ? (
        <Skeleton active paragraph={{ rows: 4 }} />
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
