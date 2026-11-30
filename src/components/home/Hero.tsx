import { ArrowRightOutlined, CheckCircleFilled, StarFilled } from '@ant-design/icons';
import { Button } from 'antd';
import * as m from 'motion/react-m';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { featuredProducts } from '../../data/mock';
import { formatPrice } from '../../lib/format';
import { SECTIONS } from '../../routes';

export function Hero() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const perks = t('home.hero.perks', { returnObjects: true }) as string[];

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-100">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-200/60 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-brand-100 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8">
        <m.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <span className="mb-6 inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100">
            {t('home.hero.badge')}
          </span>

          <h1 className="mb-6 text-4xl leading-tight font-extrabold text-slate-900 sm:text-5xl lg:text-6xl">
            {t('home.hero.title')}{' '}
            <span className="bg-gradient-to-r from-brand-500 to-brand-700 bg-clip-text text-transparent">
              {t('home.hero.highlight')}
            </span>
          </h1>

          <p className="mb-8 max-w-xl text-lg leading-relaxed text-slate-600">{t('home.hero.description')}</p>

          <div className="mb-8 flex flex-col gap-3 sm:flex-row">
            <Button type="primary" size="large" className="px-8" onClick={() => navigate(`/#${SECTIONS.featured}`)}>
              {t('home.hero.primaryCta')} <ArrowRightOutlined />
            </Button>
            <Button size="large" className="px-8" onClick={() => navigate(`/#${SECTIONS.deals}`)}>
              {t('home.hero.secondaryCta')}
            </Button>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <CheckCircleFilled className="text-brand-500" />
                {perk}
              </li>
            ))}
          </ul>
        </m.div>

        <HeroShowcase />
      </div>
    </section>
  );
}

/** Lưới sản phẩm minh hoạ + thẻ nổi. Thay bằng ảnh banner thật khi có. */
function HeroShowcase() {
  const { t } = useTranslation();
  const showcase = featuredProducts.slice(0, 4);

  return (
    <m.div
      aria-hidden
      className="relative mx-auto hidden w-full max-w-lg sm:block"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
    >
      <div className="grid grid-cols-2 gap-4">
        {showcase.map((product, index) => (
          <div
            key={product.id}
            className={`rounded-3xl bg-white p-4 shadow-xl shadow-brand-100 ${index % 2 === 1 ? 'translate-y-8' : ''}`}
          >
            <div className="mb-3 flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-6xl">
              {product.placeholder}
            </div>
            <p className="truncate text-sm font-medium text-slate-700">{product.name}</p>
            <p className="font-bold text-brand-600">{formatPrice(product.price)}</p>
          </div>
        ))}
      </div>

      <m.div
        className="absolute -top-4 -left-6 rounded-2xl bg-brand-500 px-4 py-3 text-white shadow-lg"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <p className="text-2xl leading-none font-extrabold">-50%</p>
        <p className="text-xs">{t('home.hero.floatingDiscount')}</p>
      </m.div>

      <m.div
        className="absolute -right-6 bottom-2 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <StarFilled className="text-2xl text-amber-400" />
        <div>
          <p className="font-bold text-slate-900">4.9/5</p>
          <p className="text-xs text-slate-500">{t('home.hero.floatingRating')}</p>
        </div>
      </m.div>
    </m.div>
  );
}
