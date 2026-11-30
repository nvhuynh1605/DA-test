import { useMemo, useState } from 'react';
import { ArrowLeftOutlined, MailOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { App, Button, Form, Input, Result } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AuthHeading } from '../components/auth/AuthHeading';
import { FormField } from '../components/ui/FormField';
import { getErrorMessage } from '../lib/errors';
import { ROUTES } from '../routes';
import { createEmailSchema, type EmailFormValues } from '../schemas/auth';
import { authService } from '../services/auth';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const schema = useMemo(() => createEmailSchema(t), [t]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<EmailFormValues>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    try {
      await authService.forgotPassword(email);
      setSentTo(email);
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  });

  const backLink = (
    <Link to={ROUTES.login} className="inline-flex items-center gap-2 font-medium text-brand-600 hover:text-brand-700">
      <ArrowLeftOutlined /> {t('auth.forgot.back')}
    </Link>
  );

  if (sentTo) {
    return (
      <Result
        status="success"
        title={t('auth.forgot.sentTitle')}
        subTitle={t('auth.forgot.sentDescription', { email: sentTo })}
        extra={backLink}
      />
    );
  }

  return (
    <>
      <AuthHeading title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')} />

      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          <FormField control={control} name="email" label={t('auth.fields.email')}>
            {(field) => (
              <Input
                {...field}
                size="large"
                type="email"
                autoComplete="email"
                prefix={<MailOutlined className="text-slate-400" />}
                placeholder={t('auth.fields.emailPlaceholder')}
              />
            )}
          </FormField>

          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            {t('auth.forgot.submit')}
          </Button>
        </Form>
      </form>

      <div className="mt-8 text-center">{backLink}</div>
    </>
  );
}
