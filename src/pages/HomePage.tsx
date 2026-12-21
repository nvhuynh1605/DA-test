import { useTranslation } from 'react-i18next';
import { Benefits } from '../components/home/Benefits';
import { Categories } from '../components/home/Categories';
import { FAQ } from '../components/home/FAQ';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { FlashSale } from '../components/home/FlashSale';
import { HeroBanners, MiddleBanners } from '../components/home/HomeBanners';
import { Newsletter } from '../components/home/Newsletter';
import { PromoBanner } from '../components/home/PromoBanner';
import { Stats } from '../components/home/Stats';
import { Testimonials } from '../components/home/Testimonials';
import { Seo } from '../components/seo/Seo';
import { SITE_NAME, absoluteUrl } from '../lib/seo';

/** WebSite (ô tìm kiếm trên Google) + Organization */
function homeJsonLd(description: string) {
  const home = absoluteUrl('/');
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: home,
      description,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/products')}?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: home,
      logo: absoluteUrl('/favicon.svg'),
    },
  ];
}

export function HomePage() {
  const { t } = useTranslation();
  return (
    <>
      <Seo path="/" jsonLd={homeJsonLd(t('common.tagline'))} />
      <HeroBanners />
      <FlashSale />
      <Stats />
      <Categories />
      <FeaturedProducts />
      <MiddleBanners />
      <Benefits />
      <PromoBanner />
      <Testimonials />
      <FAQ />
      <Newsletter />
    </>
  );
}
