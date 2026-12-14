import { useQuery } from '@tanstack/react-query';
import { Button, Empty, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductCard } from '../components/ui/ProductCard';
import { useAuth } from '../contexts/auth-context';
import { queryKeys } from '../lib/query';
import { ROUTES } from '../routes';
import { wishlistService } from '../services/wishlist';

/** Sản phẩm yêu thích. Bỏ trái tim trên thẻ => sản phẩm biến mất khỏi danh sách sau khi tải lại dữ liệu */
export function WishlistPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.wishlist(user?.id ?? ''),
    queryFn: wishlistService.list,
  });

  return (
    <PageContainer title={t('wishlist.title')}>
      {isPending ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : data.length === 0 ? (
        <Empty description={t('wishlist.empty')} className="py-16">
          <Link to={ROUTES.products}>
            <Button type="primary">{t('common.actions.shopNow')}</Button>
          </Link>
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
