import { useTranslation } from 'react-i18next';
import { formatPrice } from '../../lib/format';
import { absoluteImage, absoluteUrl, summarize } from '../../lib/seo';
import { ROUTES, productsByCategory } from '../../routes';
import type { ProductDetail } from '../../types';
import { Seo } from './Seo';

/** Thẻ SEO trang chi tiết: title, mô tả, ảnh chia sẻ, JSON-LD Product + BreadcrumbList */
export function ProductSeo({ product }: { product: ProductDetail }) {
  const { t } = useTranslation();
  const path = ROUTES.product(product.slug);
  const url = absoluteUrl(path);
  const images = (product.images?.length ? product.images : [product.imageUrl])
    .map(absoluteImage)
    .filter((u): u is string => Boolean(u));
  const variants = product.variants ?? [];
  const prices = variants.length > 0 ? variants.map((v) => v.price) : [product.price];
  const inStock = variants.length > 0 ? variants.some((v) => v.stock > 0) : product.stock > 0;
  const availability = `https://schema.org/${inStock ? 'InStock' : 'OutOfStock'}`;
  const description =
    summarize(product.description) ||
    t('seo.productFallback', { name: product.name, price: formatPrice(product.price) });

  const offers =
    prices.length > 1
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'VND',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability,
          url,
        }
      : {
          '@type': 'Offer',
          priceCurrency: 'VND',
          price: prices[0],
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          url,
        };

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.id,
      url,
      ...(images.length > 0 && { image: images }),
      ...(product.description && { description: summarize(product.description, 5000) }),
      category: product.category.name,
      offers,
      ...((product.reviewCount ?? 0) > 0 && {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: product.rating,
          reviewCount: product.reviewCount,
          bestRating: 5,
          worstRating: 1,
        },
      }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t('common.nav.home'), item: absoluteUrl('/') },
        {
          '@type': 'ListItem',
          position: 2,
          name: product.category.name,
          item: absoluteUrl(productsByCategory(product.category.slug)),
        },
        { '@type': 'ListItem', position: 3, name: product.name, item: url },
      ],
    },
  ];

  return (
    <Seo title={product.name} description={description} image={images[0]} path={path} type="product" jsonLd={jsonLd} />
  );
}
