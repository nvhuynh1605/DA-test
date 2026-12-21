import { useCallback, useEffect, useState } from 'react';
import { CheckCircleFilled, ShoppingCartOutlined, ThunderboltFilled } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Breadcrumb, Button, InputNumber, Result, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { ProductQa } from '../components/qa/ProductQa';
import { ProductReviews } from '../components/review/ProductReviews';
import { BoughtTogether } from '../components/product/BoughtTogether';
import { BundleDeals } from '../components/product/BundleDeals';
import { ShareButton } from '../components/product/ShareButton';
import { ProductSeo } from '../components/seo/ProductSeo';
import { Seo } from '../components/seo/Seo';
import { FlashCountdown } from '../components/product/FlashCountdown';
import { FlashSaleProgress } from '../components/product/FlashSaleProgress';
import { ProductGallery } from '../components/product/ProductGallery';
import { ProductRail } from '../components/product/ProductRail';
import { StockAlertButton } from '../components/product/StockAlertButton';
import { VariantPicker } from '../components/product/VariantPicker';
import { WishlistButton } from '../components/product/WishlistButton';
import { RatingSummary } from '../components/ui/RatingSummary';
import { useAddToCart } from '../hooks/useAddToCart';
import { API_URL, ApiError } from '../lib/api';
import { discountPercent, formatPrice } from '../lib/format';
import { queryKeys } from '../lib/query';
import { getRecentlyViewed, recordView } from '../lib/recently-viewed';
import { findVariant } from '../lib/variants';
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
  const [selection, setSelection] = useState<(string | null)[]>([]);
  const [showVariantError, setShowVariantError] = useState(false);
  const queryClient = useQueryClient();
  // Flash sale kết thúc => giá sản phẩm (và giỏ hàng) đổi
  const refreshPrices = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['products'] });
    void queryClient.invalidateQueries({ queryKey: ['cart'] });
  }, [queryClient]);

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
        <Seo title={t('product.notFound')} noindex />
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

  const options = product.options ?? [];
  const variants = product.variants ?? [];
  const hasVariants = variants.length > 0;
  // Chỉ có 1 biến thể => chọn sẵn
  const effectiveSelection = hasVariants && variants.length === 1 ? variants[0].options : selection;
  const variant = hasVariants ? findVariant(variants, effectiveSelection) : null;

  const price = variant?.price ?? product.price;
  const originalPrice = variant ? variant.originalPrice : product.originalPrice;
  const maxPrice = hasVariants ? Math.max(...variants.map((v) => v.price)) : product.price;
  const showRange = hasVariants && !variant && maxPrice > product.price;
  const stock = variant?.stock ?? product.stock;
  const discount = discountPercent(price, originalPrice);
  const outOfStock = stock <= 0;
  const maxQuantity = Math.max(1, Math.min(stock, 99));
  const flash = product.flashSale;
  const onFlashSale = flash != null && !flash.soldOut;
  // Suất flash sale còn lại (dùng chung mọi phân loại); mua nhiều hơn => cả dòng tính giá thường
  const flashLeft = flash?.quantityLimit == null ? null : Math.max(flash.quantityLimit - flash.sold, 0);
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : [];
  // Ảnh riêng của biến thể chưa có trong bộ ảnh sản phẩm => thêm vào cuối để xem được
  const variantImages = variants.map((v) => v.imageUrl).filter((url): url is string => Boolean(url));
  const galleryImages = [
    ...images,
    ...variantImages.filter((url, i) => !images.includes(url) && variantImages.indexOf(url) === i),
  ];

  const handleAdd = async (goToCart: boolean) => {
    if (hasVariants && !variant) {
      setShowVariantError(true);
      return;
    }
    const added = await add(toSummary(product), quantity, variant);
    if (added && goToCart) navigate(ROUTES.cart);
  };

  return (
    <PageContainer>
      <ProductSeo product={product} />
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
          images={galleryImages}
          highlight={variant?.imageUrl}
          placeholder={product.placeholder}
          badges={
            <div className="absolute top-4 left-4 flex flex-col gap-1">
              {onFlashSale && (
                <Tag color="volcano" icon={<ThunderboltFilled />} className="m-0 text-base font-semibold">
                  {t('flashSale.badge')}
                </Tag>
              )}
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

          {onFlashSale && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl bg-gradient-to-r from-orange-500 to-red-500 px-5 py-2.5 text-white">
              <span className="flex items-center gap-2 text-lg font-extrabold tracking-wide uppercase italic">
                <ThunderboltFilled aria-hidden className="text-yellow-300" />
                {t('flashSale.title')}
              </span>
              <span className="flex items-center gap-2 text-sm font-medium">
                {t('flashSale.endsIn')}
                <FlashCountdown target={flash.endsAt} onEnd={refreshPrices} />
              </span>
            </div>
          )}
          <div className={onFlashSale ? 'mb-6 rounded-b-2xl bg-orange-50 p-5' : 'mb-6 rounded-2xl bg-brand-50 p-5'}>
            <p className={onFlashSale ? 'text-3xl font-bold text-red-600' : 'text-3xl font-bold text-brand-600'}>
              {showRange ? `${formatPrice(product.price)} – ${formatPrice(maxPrice)}` : formatPrice(price)}
            </p>
            {originalPrice && discount > 0 && !showRange && (
              <p className="mt-1 flex flex-wrap items-center gap-3 text-slate-500">
                <span className="line-through">{formatPrice(originalPrice)}</span>
                <span className="font-medium text-red-500">
                  {t('product.youSave', { value: formatPrice(originalPrice - price) })}
                </span>
              </p>
            )}
            {onFlashSale && (
              <div className="mt-3 max-w-xs">
                <FlashSaleProgress sold={flash.sold} quantityLimit={flash.quantityLimit} />
              </div>
            )}
            {flash?.soldOut && <p className="mt-2 mb-0 text-sm text-slate-500">{t('flashSale.soldOutNote')}</p>}
            {onFlashSale && flashLeft != null && quantity > flashLeft && !outOfStock && (
              <p role="status" className="mt-2 mb-0 text-sm font-medium text-orange-600">
                {t('flashSale.quotaNote', { count: flashLeft })}
              </p>
            )}
          </div>

          {hasVariants && (
            <VariantPicker
              options={options}
              variants={variants}
              selection={effectiveSelection}
              onChange={(next) => {
                setSelection(next);
                setShowVariantError(false);
                const picked = findVariant(variants, next);
                if (picked) setQuantity((q) => Math.max(1, Math.min(q, picked.stock, 99)));
              }}
              showError={showVariantError}
            />
          )}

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
              {outOfStock ? t('product.outOfStock') : t('product.inStock', { count: stock })}
            </span>
          </div>

          <div className="mb-8 flex flex-col gap-3 sm:flex-row">
            {outOfStock ? (
              // Hết hàng (cả sản phẩm hoặc phân loại đang chọn) => đăng ký nhận thông báo khi có hàng
              <StockAlertButton
                key={variant?.id ?? 'product'}
                productId={product.id}
                variantId={variant?.id}
                onNeedVariant={hasVariants ? () => setShowVariantError(true) : undefined}
              />
            ) : (
              <>
                <Button
                  size="large"
                  icon={<ShoppingCartOutlined />}
                  loading={pending}
                  onClick={() => void handleAdd(false)}
                  className="sm:flex-1"
                >
                  {t('common.actions.addToCart')}
                </Button>
                <Button type="primary" size="large" onClick={() => void handleAdd(true)} className="sm:flex-1">
                  {t('common.actions.buyNow')}
                </Button>
              </>
            )}
            <WishlistButton product={toSummary(product)} variant="detail" />
            <ShareButton slug={product.slug} name={product.name} />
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

      <BundleDeals slug={product.slug} />

      {/* Đánh giá, hỏi đáp cần backend (dữ liệu mock không có) */}
      {API_URL && <ProductReviews slug={product.slug} />}
      {API_URL && <ProductQa slug={product.slug} />}

      <BoughtTogether productIds={[product.id]} />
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
