import { useTranslation } from 'react-i18next';
import { NavLink, useParams } from 'react-router';
import { Seo } from '../components/seo/Seo';
import { PageContainer } from '../components/ui/PageContainer';
import { cn } from '../lib/cn';
import { ROUTES } from '../routes';
import { NotFoundPage } from './NotFoundPage';

const TOPICS = {
  shipping: ROUTES.shippingPolicy,
  returns: ROUTES.returnPolicy,
} as const;

type Topic = keyof typeof TOPICS;
type PolicySection = { heading: string; items: string[] };

const isTopic = (value: string | undefined): value is Topic => value !== undefined && value in TOPICS;

/** Chính sách vận chuyển / đổi trả — nội dung trong file dịch (policies.*) */
export function PolicyPage() {
  const { topic } = useParams();
  const { t } = useTranslation();
  if (!isTopic(topic)) return <NotFoundPage />;

  const sections = t(`policies.${topic}.sections`, { returnObjects: true }) as PolicySection[];

  return (
    <PageContainer title={t(`policies.${topic}.title`)} className="max-w-5xl">
      <Seo title={t(`policies.${topic}.title`)} description={t(`policies.${topic}.intro`)} path={TOPICS[topic]} />
      <div className="grid gap-8 md:grid-cols-[200px_1fr]">
        <nav aria-label={t('policies.nav')} className="flex gap-2 md:flex-col">
          {(Object.keys(TOPICS) as Topic[]).map((key) => (
            <NavLink
              key={key}
              to={TOPICS[key]}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-2 font-medium transition',
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
                )
              }
            >
              {t(`policies.${key}.title`)}
            </NavLink>
          ))}
        </nav>

        <article className="space-y-6 rounded-2xl border border-slate-100 bg-white p-5 sm:p-8">
          <p className="text-slate-600">{t(`policies.${topic}.intro`)}</p>
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="mb-2 text-lg font-semibold text-slate-900">{section.heading}</h2>
              <ul className="list-disc space-y-1 pl-5 text-slate-600">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-sm text-slate-400">{t('policies.contact')}</p>
        </article>
      </div>
    </PageContainer>
  );
}
