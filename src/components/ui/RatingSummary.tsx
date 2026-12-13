import { StarFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { Product } from '../../types';

/**
 * "★ 4.5 (12)" hoặc "Chưa có đánh giá". Điểm do người mua chấm (backend tính trung bình).
 * Dữ liệu mock không có reviewCount => coi là có đánh giá nếu rating > 0.
 */
export function RatingSummary({ product }: { product: Pick<Product, 'rating' | 'reviewCount'> }) {
  const { t } = useTranslation();
  const count = product.reviewCount ?? (product.rating > 0 ? undefined : 0);

  if (count === 0) return <span className="text-slate-400">{t('product.noReviewsYet')}</span>;
  return (
    <span className="flex items-center gap-1">
      {/* Sao màu vàng chỉ để trang trí; con số dùng màu chữ để đủ tương phản */}
      <StarFilled className="text-amber-400" aria-hidden />
      <span className="font-medium text-slate-700">{product.rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-slate-500">({t('product.reviewCount', { count })})</span>}
    </span>
  );
}
