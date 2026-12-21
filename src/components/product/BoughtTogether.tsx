import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { queryKeys } from '../../lib/query';
import { catalogService } from '../../services/catalog';
import { ProductRail } from './ProductRail';

/**
 * "Thường được mua cùng" các sản phẩm đã cho — tính từ đơn hàng thật (chung ít nhất 2 đơn).
 * Chưa đủ dữ liệu => ẩn hẳn.
 */
export function BoughtTogether({
  productIds,
  title,
  limit = 4,
}: {
  productIds: string[];
  title?: string;
  limit?: number;
}) {
  const { t } = useTranslation();
  const ids = [...new Set(productIds)].sort().slice(0, 20);
  const { data } = useQuery({
    queryKey: [...queryKeys.boughtTogether(ids), limit],
    queryFn: () => catalogService.boughtTogether(ids, limit),
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
  });
  return <ProductRail title={title ?? t('product.boughtTogether')} products={data ?? []} />;
}
