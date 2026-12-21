import { useEffect, useMemo } from 'react';
import { GiftOutlined, LockOutlined, MailOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, App, Button, Checkbox, Form, Input } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useSearchParams } from 'react-router';
import { AuthHeading } from '../components/auth/AuthHeading';
import { SocialLogin } from '../components/auth/SocialLogin';
import { FormField } from '../components/ui/FormField';
import { useAuth } from '../contexts/auth-context';
import { API_URL } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { referralStorage } from '../lib/referral';
import { ROUTES } from '../routes';
import { authService } from '../services/auth';
import { createRegisterSchema, type RegisterFormInput, type RegisterFormValues } from '../schemas/auth';

export function RegisterPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { register } = useAuth();
  const location = useLocation();
  const schema = useMemo(() => createRegisterSchema(t), [t]);

  // Mở từ link giới thiệu (?ref=MÃ): ghi nhớ mã, hiện tên người mời + điểm thưởng
  const [params] = useSearchParams();
  const refParam = params.get('ref');
  useEffect(() => {
    if (refParam) referralStorage.set(refParam);
  }, [refParam]);
  const referralCode = (refParam ?? referralStorage.get() ?? '').trim().toUpperCase();
  const invite = useQuery({
    queryKey: ['referral-invite', referralCode],
    queryFn: () => authService.referralInvite(referralCode),
    enabled: Boolean(API_URL && referralCode),
    retry: false,
    staleTime: Infinity,
  });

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
      await register({ fullName, email, phone, password, referralCode: invite.data ? referralCode : null });
      referralStorage.clear();
      void message.success(t('auth.register.success'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    }
  });

  return (
    <>
      <AuthHeading title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} />
      {invite.data && (
        <Alert
          type="success"
          showIcon
          icon={<GiftOutlined />}
          className="mb-6"
          title={t('referral.invite.title', { name: invite.data.referrerName })}
          description={t('referral.invite.description', { points: invite.data.refereePoints })}
        />
      )}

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
