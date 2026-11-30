import { MailOutlined } from '@ant-design/icons';
import { App, Button, Input } from 'antd';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { newsletterService } from '../../services/auth';
import { Reveal } from '../ui/Reveal';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Form chỉ có 1 ô email => dùng validate có sẵn của react-hook-form (rules)
 * thay vì zod + antd Form, để bundle trang chủ nhẹ hơn (~30KB gzip).
 * Các form phức tạp (đăng nhập/đăng ký) vẫn dùng zod — xem src/schemas/auth.ts.
 */
export function Newsletter() {
  const { t } = useTranslation();
  const { message } = App.useApp();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({ defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await newsletterService.subscribe(email.trim());
      void message.success(t('home.newsletter.success'));
      reset();
    } catch {
      void message.error(t('auth.error'));
    }
  });

  return (
    <section className="bg-white py-16 sm:py-24">
      <Reveal className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100 text-2xl text-brand-600">
          <MailOutlined />
        </span>
        <h2 className="mb-3 text-3xl font-bold text-slate-900 sm:text-4xl">{t('home.newsletter.title')}</h2>
        <p className="mb-8 text-lg text-slate-600">{t('home.newsletter.description')}</p>

        <form onSubmit={onSubmit} noValidate className="mx-auto flex max-w-lg flex-col gap-3 sm:flex-row">
          <div className="flex-1 text-left">
            <Controller
              control={control}
              name="email"
              rules={{
                required: t('auth.validation.required', { field: t('auth.fields.email').toLowerCase() }),
                pattern: { value: EMAIL_PATTERN, message: t('auth.validation.email') },
              }}
              render={({ field }) => (
                <Input
                  {...field}
                  size="large"
                  type="email"
                  autoComplete="email"
                  placeholder={t('home.newsletter.placeholder')}
                  aria-label={t('auth.fields.email')}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'newsletter-error' : undefined}
                  status={errors.email ? 'error' : undefined}
                />
              )}
            />
            {errors.email && (
              <p id="newsletter-error" role="alert" className="mt-1 text-sm text-red-500">
                {errors.email.message}
              </p>
            )}
          </div>
          <Button type="primary" size="large" htmlType="submit" loading={isSubmitting} className="px-8">
            {t('home.newsletter.submit')}
          </Button>
        </form>
        <p className="mt-4 text-sm text-slate-500">{t('home.newsletter.privacy')}</p>
      </Reveal>
    </section>
  );
}
