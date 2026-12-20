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

export function HomePage() {
  return (
    <>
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
