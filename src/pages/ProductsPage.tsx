import { useEffect, useRef, useState } from 'react';
import { CloseOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Badge, Button, Drawer, Empty, Input, Pagination, Select, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ProductFilterPanel } from '../components/product/ProductFilterPanel';
import { Seo } from '../components/seo/Seo';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductCard } from '../components/ui/ProductCard';
import { cn } from '../lib/cn';
import { formatPrice } from '../lib/format';
import {
  EMPTY_FILTERS,
  countActiveFilters,
  readFilters,
  splitOption,
  toApiFilter,
  writeFilters,
  type ProductFilters,
} from '../lib/product-filters';
import { queryKeys } from '../lib/query';
import { catalogService } from '../services/catalog';
import { ROUTES, productsByCategory } from '../routes';
import type { ProductSort } from '../types';

const PAGE_SIZE = 12;
const SORTS: ProductSort[] = ['newest', 'best_selling', 'price_asc', 'price_desc', 'rating'];

/**
 * Danh sách sản phẩm + bộ lọc nâng cao. Mọi điều kiện nằm trên URL (xem lib/product-filters.ts)
 * => chia sẻ link, bấm Back/Forward đều giữ đúng kết quả.
 */
export function ProductsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filters = readFilters(params);
  const sortParam = params.get('sort') as ProductSort | null;
  const sort: ProductSort = sortParam && SORTS.includes(sortParam) ? sortParam : 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [keyword, setKeyword] = useState(filters.q);
  useEffect(() => setKeyword(filters.q), [filters.q]);

  const apiFilter = toApiFilter(filters);
  const categoriesQuery = useQuery({ queryKey: queryKeys.categories, queryFn: catalogService.categories });
  const search = { ...apiFilter, sort, page, size: PAGE_SIZE };
  const productsQuery = useQuery({
    queryKey: queryKeys.products(search),
    queryFn: () => catalogService.search(search),
    placeholderData: keepPreviousData, // giữ kết quả cũ trong lúc tải trang mới => không bị nháy
  });
  const facetsQuery = useQuery({
    queryKey: queryKeys.productFacets(apiFilter),
    queryFn: () => catalogService.facets(apiFilter),
    placeholderData: keepPreviousData,
  });

  // URL mới nhất: React Router cập nhật URL bất đồng bộ => bấm nhanh nhiều lựa chọn liên tiếp phải cộng dồn
  // trên kết quả của lần bấm trước, không phải trên URL của lần render cũ.
  const latestParams = useRef(params);
  const paramsKey = params.toString();
  useEffect(() => {
    latestParams.current = new URLSearchParams(paramsKey);
  }, [paramsKey]);
  const applyFilters = (update: ProductFilters | ((current: ProductFilters) => ProductFilters)) => {
    const current = latestParams.current;
    const next = writeFilters(current, typeof update === 'function' ? update(readFilters(current)) : update);
    latestParams.current = next;
    setParams(next);
  };
  const setPage = (next: number) => {
    const updated = new URLSearchParams(latestParams.current);
    if (next > 1) updated.set('page', String(next));
    else updated.delete('page');
    latestParams.current = updated;
    setParams(updated);
  };
  const setSort = (value: ProductSort) => {
    const updated = new URLSearchParams(latestParams.current);
    if (value === 'newest') updated.delete('sort');
    else updated.set('sort', value);
    updated.delete('page');
    latestParams.current = updated;
    setParams(updated);
  };
  const clearAll = () => applyFilters((current) => ({ ...EMPTY_FILTERS, q: current.q }));

  const activeCount = countActiveFilters(filters);
  const singleCategory =
    filters.categories.length === 1 ? categoriesQuery.data?.find((c) => c.slug === filters.categories[0]) : undefined;
  const data = productsQuery.data;
  const facets = facetsQuery.data;

  const panel = <ProductFilterPanel filters={filters} facets={facets} onChange={applyFilters} />;

  // Chỉ lập chỉ mục trang "tất cả" và trang 1 danh mục; tìm kiếm / lọc / sắp xếp => noindex (trùng nội dung)
  const narrowed =
    Boolean(filters.q) ||
    filters.categories.length > 1 ||
    activeCount > filters.categories.length ||
    params.has('sort');
  const seoTitle = filters.q
    ? t('seo.searchTitle', { q: filters.q })
    : (singleCategory?.name ?? t('product.allProducts'));
  const seoDescription = singleCategory
    ? t('seo.categoryDescription', { name: singleCategory.name })
    : t('seo.productsDescription');

  return (
    <PageContainer title={singleCategory?.name ?? t('product.allProducts')}>
      <Seo
        title={seoTitle}
        description={seoDescription}
        path={singleCategory ? productsByCategory(singleCategory.slug) : ROUTES.products}
        noindex={narrowed}
      />
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Input.Search
          allowClear
          size="large"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(value) => applyFilters((current) => ({ ...current, q: value }))}
          placeholder={t('product.searchPlaceholder')}
          prefix={<SearchOutlined className="text-slate-400" />}
          enterButton={t('common.actions.search')}
          className="lg:max-w-md"
        />
        <div className="flex items-center gap-2">
          <Badge count={activeCount} size="small" className="lg:hidden">
            <Button size="large" icon={<FilterOutlined />} onClick={() => setDrawerOpen(true)}>
              {t('product.filters.title')}
            </Button>
          </Badge>
          <span className="ml-auto hidden text-slate-500 sm:inline">{t('product.sort.label')}</span>
          <Select
            size="large"
            value={sort}
            onChange={setSort}
            aria-label={t('product.sort.label')}
            options={SORTS.map((value) => ({ value, label: t(`product.sort.${value}`) }))}
            className="min-w-44"
          />
        </div>
      </div>

      {/* Mobile: danh mục dạng "chip" cuộn ngang để chuyển nhanh (bộ lọc đầy đủ trong ngăn kéo) */}
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-2 lg:hidden">
        {[{ slug: '', name: t('product.allCategories'), icon: '🛍️' }, ...(categoriesQuery.data ?? [])].map((c) => {
          const pressed = c.slug ? filters.categories.includes(c.slug) : filters.categories.length === 0;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => applyFilters((current) => ({ ...current, categories: c.slug ? [c.slug] : [] }))}
              aria-pressed={pressed}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition',
                pressed
                  ? 'border-brand-500 bg-brand-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-600',
              )}
            >
              <span aria-hidden>{c.icon}</span>
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside aria-label={t('product.filters.title')} className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          {panel}
        </aside>

        <div>
          {activeCount > 0 && (
            <ActiveFilters filters={filters} facets={facets} onChange={applyFilters} onClear={clearAll} />
          )}

          {productsQuery.isError ? (
            <LoadError error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
          ) : !data ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} active paragraph={{ rows: 4 }} />
              ))}
            </div>
          ) : data.items.length === 0 ? (
            <Empty description={t('product.empty')} className="py-16">
              {(activeCount > 0 || filters.q) && (
                <Button onClick={() => applyFilters(EMPTY_FILTERS)}>{t('product.clearFilters')}</Button>
              )}
            </Empty>
          ) : (
            <>
              <p className="mb-4 text-sm text-slate-500" aria-live="polite">
                {t('product.resultCount', { count: data.totalItems })}
              </p>
              <ul className={cn('grid grid-cols-2 gap-4 md:grid-cols-3', productsQuery.isFetching && 'opacity-60')}>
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
                    setPage(next);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="left"
        size={340}
        title={t('product.filters.title')}
        footer={
          <div className="flex gap-2">
            <Button block disabled={activeCount === 0} onClick={clearAll}>
              {t('product.clearFilters')}
            </Button>
            <Button block type="primary" onClick={() => setDrawerOpen(false)}>
              {t('product.filters.showResults', { count: facets?.total ?? data?.totalItems ?? 0 })}
            </Button>
          </div>
        }
      >
        {panel}
      </Drawer>
    </PageContainer>
  );
}

/** Các điều kiện đang lọc (bấm × để bỏ từng cái) + xoá tất cả */
function ActiveFilters({
  filters,
  facets,
  onChange,
  onClear,
}: {
  filters: ProductFilters;
  facets?: { categories: { slug: string; name: string }[] };
  onChange: (update: (current: ProductFilters) => ProductFilters) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const tags: { key: string; label: string; remove: (current: ProductFilters) => ProductFilters }[] = [];

  for (const slug of filters.categories) {
    tags.push({
      key: `c-${slug}`,
      label: facets?.categories.find((c) => c.slug === slug)?.name ?? slug,
      remove: (f) => ({ ...f, categories: f.categories.filter((c) => c !== slug) }),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const { minPrice: min, maxPrice: max } = filters;
    tags.push({
      key: 'price',
      label:
        min !== undefined && max !== undefined
          ? `${formatPrice(min)} – ${formatPrice(max)}`
          : min !== undefined
            ? t('product.filters.priceFrom', { value: formatPrice(min) })
            : t('product.filters.priceTo', { value: formatPrice(max!) }),
      remove: (f) => ({ ...f, minPrice: undefined, maxPrice: undefined }),
    });
  }
  if (filters.rating) {
    tags.push({
      key: 'rating',
      label: `${t('product.filters.ratingAtLeast', { count: filters.rating })} ★`,
      remove: (f) => ({ ...f, rating: undefined }),
    });
  }
  for (const key of ['inStock', 'onSale', 'newArrival'] as const) {
    if (filters[key]) {
      tags.push({ key, label: t(`product.filters.${key}`), remove: (f) => ({ ...f, [key]: false }) });
    }
  }
  for (const option of filters.options) {
    const { name, value } = splitOption(option);
    tags.push({
      key: `o-${option}`,
      label: `${name}: ${value}`,
      remove: (f) => ({ ...f, options: f.options.filter((o) => o !== option) }),
    });
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {tags.map((tag) => (
        <Tag
          key={tag.key}
          closable
          onClose={(e) => {
            e.preventDefault();
            onChange(tag.remove);
          }}
          closeIcon={<CloseOutlined aria-label={t('product.filters.remove', { name: tag.label })} />}
          className="m-0 rounded-full px-3 py-1 text-sm"
        >
          {tag.label}
        </Tag>
      ))}
      <Button type="link" size="small" onClick={onClear}>
        {t('product.filters.clearAll')}
      </Button>
    </div>
  );
}
