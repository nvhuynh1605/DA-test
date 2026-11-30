import { ArrowRightOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { featuredProducts } from '../../data/mock';
import { SECTIONS } from '../../routes';
import { Carousel } from '../ui/Carousel';
import { ProductCard } from '../ui/ProductCard';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

export function FeaturedProducts() {
  const { t } = useTranslation();

  return (
    <section id={SECTIONS.featured} className="bg-slate-50 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          align="left"
          eyebrow={t('home.featured.eyebrow')}
          title={t('home.featured.title')}
          description={t('home.featured.description')}
          action={
            // TODO: trỏ tới trang danh sách sản phẩm khi có
            <a href="#" className="inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-700">
              {t('common.actions.viewAll')} <ArrowRightOutlined />
            </a>
          }
        />

        <Reveal>
          <Carousel
            ariaLabel={t('home.featured.title')}
            slideClassName="basis-[75%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4"
          >
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </Carousel>
        </Reveal>
      </div>
    </section>
  );
}
