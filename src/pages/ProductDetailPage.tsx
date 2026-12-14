import { useEffect, useState } from 'react';
import { CheckCircleFilled, ShoppingCartOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Breadcrumb, Button, InputNumber, Result, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductReviews } from '../components/review/ProductReviews';
import { ProductGallery } from '../components/product/ProductGallery';
import { ProductRail } from '../components/product/ProductRail';
import { WishlistButton } from '../components/product/WishlistButton';
import { RatingSummary } from '../components/ui/RatingSummary';
import { useAddToCart } from '../hooks/useAddToCart';
import { API_URL, ApiError } from '../lib/api';
import { discountPercent, formatPrice } from '../lib/format';
import { queryKeys } from '../lib/query';
import { getRecentlyViewed, recordView } from '../lib/recently-viewed';
import { productsByCategory, ROUTES } from '../routes';
import { catalogService } from '../services/catalog';
import type { Product, ProductDetail } from '../types';

const toSummary = (p: ProductDetail): Product => ({ ...p, categoryId: p.category.id });

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { add, pending } = useAddToCart();
  const [quantity, setQuantity] = useState(1);

  const {
    data: product,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.product(slug),
    queryFn: () => catalogService.product(slug),
  });

  // Danh sách "đã xem" lấy TRƯỚC khi ghi sản phẩm này => không hiện chính nó
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const loadedSlug = product?.slug;
  useEffect(() => {
    if (!loadedSlug) return;
    setRecentSlugs(
      getRecentlyViewed()
        .filter((s) => s !== loadedSlug)
        .slice(0, 4),
    );
    recordView(loadedSlug);
  }, [loadedSlug]);

  if (isPending) {
    return (
      <PageContainer>
        <div className="grid gap-10 md:grid-cols-2">
          <Skeleton.Node active className="!aspect-square !h-auto !w-full" />
          <Skeleton active paragraph={{ rows: 8 }} />
        </div>
      </PageContainer>
    );
  }

  const notFound = product === null || (error instanceof ApiError && error.status === 404);
  if (notFound) {
    return (
      <PageContainer>
        <Result
          status="404"
          title={t('product.notFound')}
          subTitle={t('product.notFoundDescription')}
          extra={
            <Link to={ROUTES.products}>
              <Button type="primary">{t('common.actions.continueShopping')}</Button>
            </Link>
          }
        />
      </PageContainer>
    );
  }
  if (isError || !product) return <LoadError error={error} onRetry={() => void refetch()} />;

  const discount = discountPercent(product.price, product.originalPrice);
  const outOfStock = product.stock <= 0;
  const maxQuantity = Math.max(1, Math.min(product.stock, 99));

  const handleAdd = async (goToCart: boolean) => {
    const added = await add(toSummary(product), quantity);
    if (added && goToCart) navigate(ROUTES.cart);
  };

  return (
    <PageContainer>
      <Breadcrumb
        className="mb-6"
        items={[
          { title: <Link to={ROUTES.home}>{t('common.nav.home')}</Link> },
          { title: <Link to={productsByCategory(product.category.slug)}>{product.category.name}</Link> },
          { title: product.name },
        ]}
      />

      <div className="grid gap-10 md:grid-cols-2">
        <ProductGallery
          key={product.slug}
          name={product.name}
          images={product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []}
          placeholder={product.placeholder}
          badges={
            <div className="absolute top-4 left-4 flex flex-col gap-1">
              {discount > 0 && (
                <Tag color="red" className="m-0 text-base font-semibold">
                  -{discount}%
                </Tag>
              )}
              {product.isNew && (
                <Tag color="cyan" className="m-0 font-semibold">
                  NEW
                </Tag>
              )}
            </div>
          }
        />

        <div>
          <h1 className="mb-3 text-2xl font-bold text-slate-900 sm:text-3xl">{product.name}</h1>
          <div className="mb-6 flex items-center gap-3 text-slate-500">
            {API_URL ? (
              <a href="#reviews" className="text-inherit hover:underline">
                <RatingSummary product={product} />
              </a>
            ) : (
              <RatingSummary product={product} />
            )}
            <span aria-hidden>·</span>
            <span>{t('common.soldCount', { value: product.soldCount.toLocaleString(i18n.language) })}</span>
          </div>

          <div className="mb-6 rounded-2xl bg-brand-50 p-5">
            <p className="text-3xl font-bold text-brand-600">{formatPrice(product.price)}</p>
            {product.originalPrice && discount > 0 && (
              <p className="mt-1 flex flex-wrap items-center gap-3 text-slate-500">
                <span className="line-through">{formatPrice(product.originalPrice)}</span>
                <span className="font-medium text-red-500">
                  {t('product.youSave', { value: formatPrice(product.originalPrice - product.price) })}
                </span>
              </p>
            )}
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-4">
            <span className="font-medium text-slate-700">{t('product.quantity')}</span>
            <InputNumber
              size="large"
              min={1}
              max={maxQuantity}
              value={quantity}
              onChange={(value) => setQuantity(value ?? 1)}
              disabled={outOfStock}
              aria-label={t('product.quantity')}
            />
            <span className={outOfStock ? 'font-medium text-red-500' : 'text-sm text-slate-500'}>
              {outOfStock ? t('product.outOfStock') : t('product.inStock', { count: product.stock })}
            </span>
          </div>

          <div className="mb-8 flex flex-col gap-3 sm:flex-row">
            <Button
              size="large"
              icon={<ShoppingCartOutlined />}
              disabled={outOfStock}
              loading={pending}
              onClick={() => void handleAdd(false)}
              className="sm:flex-1"
            >
              {t('common.actions.addToCart')}
            </Button>
            <Button
              type="primary"
              size="large"
              disabled={outOfStock}
              onClick={() => void handleAdd(true)}
              className="sm:flex-1"
            >
              {t('common.actions.buyNow')}
            </Button>
            <WishlistButton product={toSummary(product)} variant="detail" />
          </div>

          <ul className="mb-8 space-y-2 text-slate-600">
            {(t('product.perks', { returnObjects: true }) as string[]).map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <CheckCircleFilled className="text-brand-500" /> {perk}
              </li>
            ))}
          </ul>

          <section>
            <h2 className="mb-2 text-lg font-semibold text-slate-900">{t('product.description')}</h2>
            <p className="whitespace-pre-line text-slate-600">{product.description || t('product.noDescription')}</p>
          </section>
        </div>
      </div>

      {/* Đánh giá cần backend (dữ liệu mock không có) */}
      {API_URL && <ProductReviews slug={product.slug} />}

      <RelatedProducts slug={product.slug} />
      <RecentlyViewed slugs={recentSlugs} />
    </PageContainer>
  );
}

function RelatedProducts({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const { data, isPending } = useQuery({
    queryKey: queryKeys.related(slug),
    queryFn: () => catalogService.related(slug, 4),
  });
  return <ProductRail title={t('product.related')} products={data} loading={isPending} />;
}

function RecentlyViewed({ slugs }: { slugs: string[] }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: queryKeys.productsBySlugs(slugs),
    queryFn: () => catalogService.bySlugs(slugs),
    enabled: slugs.length > 0,
  });
  return <ProductRail title={t('product.recentlyViewed')} products={slugs.length > 0 ? data : []} />;
}
