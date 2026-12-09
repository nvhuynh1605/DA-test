import { useEffect, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button, Empty, Input, Pagination, Select, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductCard } from '../components/ui/ProductCard';
import { cn } from '../lib/cn';
import { queryKeys } from '../lib/query';
import { catalogService } from '../services/catalog';
import type { ProductSort } from '../types';

const PAGE_SIZE = 12;
const SORTS: ProductSort[] = ['newest', 'best_selling', 'price_asc', 'price_desc', 'rating'];

/**
 * Danh sách sản phẩm. Bộ lọc nằm trên URL (?category=&q=&sort=&page=)
 * => chia sẻ link, bấm Back/Forward đều giữ đúng kết quả.
 */
export function ProductsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();

  const category = params.get('category') ?? '';
  const q = params.get('q') ?? '';
  const sortParam = params.get('sort') as ProductSort | null;
  const sort: ProductSort = sortParam && SORTS.includes(sortParam) ? sortParam : 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [keyword, setKeyword] = useState(q);
  useEffect(() => setKeyword(q), [q]);

  const categoriesQuery = useQuery({ queryKey: queryKeys.categories, queryFn: catalogService.categories });
  const search = { category: category || undefined, q: q || undefined, sort, page, size: PAGE_SIZE };
  const productsQuery = useQuery({
    queryKey: queryKeys.products(search),
    queryFn: () => catalogService.search(search),
    placeholderData: keepPreviousData, // giữ kết quả cũ trong lúc tải trang mới => không bị nháy
  });

  /** Đổi 1 tham số lọc; mọi thay đổi (trừ đổi trang) đưa về trang 1 */
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const activeCategory = categoriesQuery.data?.find((c) => c.slug === category);
  const data = productsQuery.data;
  const hasFilters = Boolean(category || q);

  return (
    <PageContainer title={activeCategory?.name ?? t('product.allProducts')}>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Input.Search
          allowClear
          size="large"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(value) => update({ q: value.trim() || null })}
          placeholder={t('product.searchPlaceholder')}
          prefix={<SearchOutlined className="text-slate-400" />}
          enterButton={t('common.actions.search')}
          className="lg:max-w-md"
        />
        <div className="flex items-center gap-2">
          <span className="text-slate-500">{t('product.sort.label')}</span>
          <Select
            size="large"
            value={sort}
            onChange={(value) => update({ sort: value === 'newest' ? null : value })}
            options={SORTS.map((value) => ({ value, label: t(`product.sort.${value}`) }))}
            className="min-w-44"
          />
        </div>
      </div>

      {/* Danh mục dạng "chip" cuộn ngang trên mobile */}
      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ slug: '', name: t('product.allCategories'), icon: '🛍️' }, ...(categoriesQuery.data ?? [])].map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => update({ category: c.slug || null })}
            aria-pressed={category === c.slug}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition',
              category === c.slug
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-600',
            )}
          >
            <span aria-hidden>{c.icon}</span>
            {c.name}
          </button>
        ))}
      </div>

      {productsQuery.isError ? (
        <LoadError error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
      ) : !data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} active paragraph={{ rows: 4 }} />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <Empty description={t('product.empty')} className="py-16">
          {hasFilters && <Button onClick={() => setParams(new URLSearchParams())}>{t('product.clearFilters')}</Button>}
        </Empty>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">{t('product.resultCount', { count: data.totalItems })}</p>
          <ul
            className={cn(
              'grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4',
              productsQuery.isFetching && 'opacity-60',
            )}
          >
            {data.items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {data.totalPages > 1 && (
            <Pagination
              className="mt-10 flex justify-center"
              current={data.page}
              pageSize={PAGE_SIZE}
              total={data.totalItems}
              showSizeChanger={false}
              onChange={(next) => {
                update({ page: next > 1 ? String(next) : null });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </>
      )}
    </PageContainer>
  );
}
