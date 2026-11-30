import { CopyOutlined, GiftOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ROUTES, SECTIONS } from '../../routes';
import { Reveal } from '../ui/Reveal';

export function PromoBanner() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const code = t('home.promo.code');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      void message.success(t('home.promo.copied'));
    } catch {
      void message.info(code);
    }
  };

  return (
    <section id={SECTIONS.deals} className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-400 via-brand-500 to-brand-600 px-6 py-12 text-white sm:px-12 sm:py-16">
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute -top-20 -right-10 h-72 w-72 rounded-full bg-white/15 blur-2xl" />
              <GiftOutlined className="absolute -right-6 -bottom-10 rotate-12 text-[12rem] text-white/10" />
            </div>

            <div className="relative max-w-2xl">
              <span className="mb-4 inline-block rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">
                {t('home.promo.badge')}
              </span>
              <h2 className="mb-4 text-3xl font-bold sm:text-4xl">{t('home.promo.title')}</h2>
              <p className="mb-8 text-lg text-brand-50">{t('home.promo.description')}</p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex items-center justify-between gap-4 rounded-xl border-2 border-dashed border-white/70 bg-white/10 px-5 py-3 font-mono text-lg font-bold tracking-widest transition hover:bg-white/20"
                  aria-label={`${t('home.promo.copy')}: ${code}`}
                >
                  {code}
                  <CopyOutlined />
                </button>
                <Button
                  size="large"
                  className="border-white bg-white px-8 text-brand-600 hover:bg-brand-50"
                  onClick={() => navigate(ROUTES.register)}
                >
                  {t('home.promo.cta')}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
