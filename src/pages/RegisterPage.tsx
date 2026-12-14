import { useMemo } from 'react';
import { LockOutlined, MailOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { App, Button, Checkbox, Form, Input } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { AuthHeading } from '../components/auth/AuthHeading';
import { SocialLogin } from '../components/auth/SocialLogin';
import { FormField } from '../components/ui/FormField';
import { useAuth } from '../contexts/auth-context';
import { getErrorMessage } from '../lib/errors';
import { ROUTES } from '../routes';
import { createRegisterSchema, type RegisterFormInput, type RegisterFormValues } from '../schemas/auth';

export function RegisterPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { register } = useAuth();
  const location = useLocation();
  const schema = useMemo(() => createRegisterSchema(t), [t]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched', // validate khi rời ô nhập, sau đó validate theo từng ký tự
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '', agree: false },
  });

  // `values` đã qua zod: trim, chuẩn hoá số điện thoại...
  const onSubmit = handleSubmit(async ({ fullName, email, phone, password }) => {
    try {
      await register({ fullName, email, phone, password });
      void message.success(t('auth.register.success'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} />

      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          <FormField control={control} name="fullName" label={t('auth.fields.fullName')}>
            {(field) => (
              <Input
                {...field}
                size="large"
                autoComplete="name"
                prefix={<UserOutlined className="text-slate-400" />}
                placeholder={t('auth.fields.fullNamePlaceholder')}
              />
            )}
          </FormField>

          <div className="grid gap-x-4 sm:grid-cols-2">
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

            <FormField control={control} name="phone" label={t('auth.fields.phone')}>
              {(field) => (
                <Input
                  {...field}
                  size="large"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  prefix={<PhoneOutlined className="text-slate-400" />}
                  placeholder={t('auth.fields.phonePlaceholder')}
                />
              )}
            </FormField>
          </div>

          <FormField control={control} name="password" label={t('auth.fields.password')}>
            {(field) => (
              <Input.Password
                {...field}
                size="large"
                autoComplete="new-password"
                prefix={<LockOutlined className="text-slate-400" />}
                placeholder={t('auth.fields.passwordPlaceholder')}
              />
            )}
          </FormField>

          <FormField control={control} name="confirmPassword" label={t('auth.fields.confirmPassword')}>
            {(field) => (
              <Input.Password
                {...field}
                size="large"
                autoComplete="new-password"
                prefix={<LockOutlined className="text-slate-400" />}
                placeholder={t('auth.fields.confirmPasswordPlaceholder')}
              />
            )}
          </FormField>

          <FormField control={control} name="agree">
            {({ value, onChange, ...field }) => (
              <Checkbox {...field} checked={value} onChange={(e) => onChange(e.target.checked)}>
                {t('auth.fields.agreePrefix')}{' '}
                <a href="#" className="text-brand-600">
                  {t('auth.fields.agreeTerms')}
                </a>{' '}
                {t('auth.fields.agreeAnd')}{' '}
                <a href="#" className="text-brand-600">
                  {t('auth.fields.agreePrivacy')}
                </a>
              </Checkbox>
            )}
          </FormField>

          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            {t('auth.register.submit')}
          </Button>
        </Form>
      </form>

      <SocialLogin mode="register" />

      <p className="mt-8 text-center text-slate-600">
        {t('auth.register.hasAccount')}{' '}
        <Link to={ROUTES.login} state={location.state} className="font-semibold text-brand-600 hover:text-brand-700">
          {t('auth.register.loginLink')}
        </Link>
      </p>
    </>
  );
}
