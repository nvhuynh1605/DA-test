import { useTranslation } from 'react-i18next';
import { categories } from '../../data/mock';
import { SECTIONS } from '../../routes';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

export function Categories() {
  const { t, i18n } = useTranslation();

  return (
    <section id={SECTIONS.categories} className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t('home.categories.eyebrow')}
          title={t('home.categories.title')}
          description={t('home.categories.description')}
        />

        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((category, index) => (
            <Reveal as="li" key={category.id} delay={index * 0.05}>
              {/* TODO: trỏ tới trang danh mục khi có, vd: /danh-muc/${category.slug} */}
              <a
                href={`#${SECTIONS.featured}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-100 bg-white p-6 text-center transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-100"
              >
                <span
                  aria-hidden
                  className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-4xl transition group-hover:scale-110 group-hover:bg-brand-100"
                >
                  {category.icon}
                </span>
                <span className="font-semibold text-slate-800">{category.name}</span>
                <span className="text-xs text-slate-500">
                  {t('common.productsCount', { value: category.productCount.toLocaleString(i18n.language) })}
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
