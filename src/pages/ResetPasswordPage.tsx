import { useMemo, useState } from 'react';
import { LockOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { App, Button, Form, Input, Result } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { AuthHeading } from '../components/auth/AuthHeading';
import { FormField } from '../components/ui/FormField';
import { ApiError } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { ROUTES } from '../routes';
import { createResetPasswordSchema, type ResetPasswordFormValues } from '../schemas/auth';
import { authService } from '../services/auth';

/** Mở từ link trong email: /reset-password?token=... */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'form' | 'done' | 'invalid'>(token ? 'form' : 'invalid');
  const schema = useMemo(() => createResetPasswordSchema(t), [t]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      await authService.resetPassword(token, password);
      setStatus('done');
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_RESET_TOKEN') setStatus('invalid');
      else void message.error(getErrorMessage(error, t));
    }
  });

  if (status === 'done') {
    return (
      <Result
        status="success"
        title={t('auth.reset.successTitle')}
        subTitle={t('auth.reset.successDescription')}
        extra={
          <Link to={ROUTES.login}>
            <Button type="primary" size="large">
              {t('common.actions.login')}
            </Button>
          </Link>
        }
      />
    );
  }

  if (status === 'invalid') {
    return (
      <Result
        status="warning"
        title={t('auth.reset.invalidLink')}
        extra={
          <Link to={ROUTES.forgotPassword}>
            <Button type="primary" size="large">
              {t('auth.reset.requestNew')}
            </Button>
          </Link>
        }
      />
    );
  }

  const lockIcon = <LockOutlined className="text-slate-400" />;

  return (
    <>
      <AuthHeading title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          <FormField control={control} name="password" label={t('account.newPassword')}>
            {(field) => (
              <Input.Password
                {...field}
                size="large"
                autoComplete="new-password"
                prefix={lockIcon}
                placeholder={t('auth.fields.passwordPlaceholder')}
              />
            )}
          </FormField>
          <FormField control={control} name="confirmPassword" label={t('account.confirmNewPassword')}>
            {(field) => (
              <Input.Password
                {...field}
                size="large"
                autoComplete="new-password"
                prefix={lockIcon}
                placeholder={t('auth.fields.confirmPasswordPlaceholder')}
              />
            )}
          </FormField>
          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            {t('auth.reset.submit')}
          </Button>
        </Form>
      </form>
    </>
  );
}
