import { ArrowRightOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { queryKeys } from '../../lib/query';
import { ROUTES, SECTIONS } from '../../routes';
import { catalogService } from '../../services/catalog';
import { Carousel } from '../ui/Carousel';
import { ProductCard } from '../ui/ProductCard';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

export function FeaturedProducts() {
  const { t } = useTranslation();
  const { data: products, isPending } = useQuery({
    queryKey: queryKeys.featured,
    queryFn: () => catalogService.featured(8),
  });

  return (
    <section id={SECTIONS.featured} className="bg-slate-50 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          align="left"
          eyebrow={t('home.featured.eyebrow')}
          title={t('home.featured.title')}
          description={t('home.featured.description')}
          action={
            <Link
              to={`${ROUTES.products}?sort=best_selling`}
              className="inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-700"
            >
              {t('common.actions.viewAll')} <ArrowRightOutlined />
            </Link>
          }
        />

        {isPending ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton.Node key={i} active className="!aspect-[3/4] !h-auto !w-full" />
            ))}
          </div>
        ) : (
          <Reveal>
            <Carousel
              ariaLabel={t('home.featured.title')}
              slideClassName="basis-[75%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4"
            >
              {(products ?? []).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </Carousel>
          </Reveal>
        )}
      </div>
    </section>
  );
}
