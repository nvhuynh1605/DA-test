import { useMemo } from 'react';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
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
import { createLoginSchema, type LoginFormValues } from '../schemas/auth';

export function LoginPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { login } = useAuth();
  const location = useLocation();
  const schema = useMemo(() => createLoginSchema(t), [t]);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', remember: true },
  });

  // Đăng nhập thành công => AuthLayout tự chuyển hướng về trang trước đó
  const onSubmit = handleSubmit(async (values) => {
    try {
      // null: tài khoản bật xác thực 2 lớp => AuthLayout hiện bước nhập mã
      if (await login(values)) void message.success(t('auth.login.success'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.login.title')} subtitle={t('auth.login.subtitle')} />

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

          <FormField control={control} name="password" label={t('auth.fields.password')}>
            {(field) => (
              <Input.Password
                {...field}
                size="large"
                autoComplete="current-password"
                prefix={<LockOutlined className="text-slate-400" />}
                placeholder={t('auth.fields.passwordPlaceholder')}
              />
            )}
          </FormField>

          <div className="mb-6 flex items-center justify-between">
            <FormField control={control} name="remember" className="mb-0">
              {({ value, onChange, ...field }) => (
                <Checkbox {...field} checked={value} onChange={(e) => onChange(e.target.checked)}>
                  {t('auth.fields.remember')}
                </Checkbox>
              )}
            </FormField>
            <Link to={ROUTES.forgotPassword} className="text-sm font-medium text-brand-600 hover:text-brand-700">
              {t('auth.login.forgot')}
            </Link>
          </div>

          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            {t('auth.login.submit')}
          </Button>
        </Form>
      </form>

      <SocialLogin />

      <p className="mt-8 text-center text-slate-600">
        {t('auth.login.noAccount')}{' '}
        <Link to={ROUTES.register} state={location.state} className="font-semibold text-brand-600 hover:text-brand-700">
          {t('auth.login.registerLink')}
        </Link>
      </p>
    </>
  );
}
