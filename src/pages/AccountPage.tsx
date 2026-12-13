import { useMemo } from 'react';
import { LockOutlined, MailOutlined, PhoneOutlined, UserOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { App, Button, Form, Input } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { AddressBook } from '../components/account/AddressBook';
import { FormField } from '../components/ui/FormField';
import { PageContainer } from '../components/ui/PageContainer';
import { useAuth } from '../contexts/auth-context';
import { ApiError } from '../lib/api';
import { applyFieldErrors, getErrorMessage } from '../lib/errors';
import {
  createChangePasswordSchema,
  createProfileSchema,
  type ChangePasswordFormValues,
  type ProfileFormInput,
  type ProfileFormValues,
} from '../schemas/auth';
import { accountService } from '../services/account';

export function AccountPage() {
  const { t } = useTranslation();
  return (
    <PageContainer title={t('account.title')} className="max-w-4xl">
      <div className="grid gap-6 md:grid-cols-2">
        <ProfileForm />
        <ChangePasswordForm />
        <AddressBook />
      </div>
    </PageContainer>
  );
}

function ProfileForm() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user, updateUser } = useAuth();
  const schema = useMemo(() => createProfileSchema(t), [t]);

  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: user?.fullName ?? '', phone: user?.phone ?? '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await accountService.updateProfile(values);
      updateUser(updated);
      reset({ fullName: updated.fullName, phone: updated.phone ?? '' });
      void message.success(t('account.profileSaved'));
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['fullName', 'phone'])) void message.error(getErrorMessage(error, t));
    }
  });

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('account.profile')}</h2>
      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          <Form.Item label={t('auth.fields.email')} extra={t('account.emailHint')}>
            <Input size="large" value={user?.email} disabled prefix={<MailOutlined className="text-slate-400" />} />
          </Form.Item>
          <FormField control={control} name="fullName" label={t('auth.fields.fullName')}>
            {(field) => (
              <Input {...field} size="large" autoComplete="name" prefix={<UserOutlined className="text-slate-400" />} />
            )}
          </FormField>
          <FormField control={control} name="phone" label={t('auth.fields.phone')}>
            {(field) => (
              <Input
                {...field}
                size="large"
                type="tel"
                autoComplete="tel"
                prefix={<PhoneOutlined className="text-slate-400" />}
              />
            )}
          </FormField>
          <Button type="primary" size="large" htmlType="submit" loading={isSubmitting} disabled={!isDirty}>
            {t('common.actions.saveChanges')}
          </Button>
        </Form>
      </form>
    </section>
  );
}

function ChangePasswordForm() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const schema = useMemo(() => createChangePasswordSchema(t), [t]);

  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await accountService.changePassword({ currentPassword, newPassword });
      reset();
      void message.success(t('account.passwordChanged'));
    } catch (error) {
      // Sai mật khẩu hiện tại => hiện lỗi ngay dưới ô đó
      if (error instanceof ApiError && error.code === 'WRONG_PASSWORD') {
        setError('currentPassword', { type: 'server', message: error.message });
      } else if (!applyFieldErrors(error, setError, ['currentPassword', 'newPassword'])) {
        void message.error(getErrorMessage(error, t));
      }
    }
  });

  const lockIcon = <LockOutlined className="text-slate-400" />;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{t('account.password')}</h2>
      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          <FormField control={control} name="currentPassword" label={t('account.currentPassword')}>
            {(field) => <Input.Password {...field} size="large" autoComplete="current-password" prefix={lockIcon} />}
          </FormField>
          <FormField control={control} name="newPassword" label={t('account.newPassword')}>
            {(field) => <Input.Password {...field} size="large" autoComplete="new-password" prefix={lockIcon} />}
          </FormField>
          <FormField control={control} name="confirmPassword" label={t('account.confirmNewPassword')}>
            {(field) => <Input.Password {...field} size="large" autoComplete="new-password" prefix={lockIcon} />}
          </FormField>
          <Button type="primary" size="large" htmlType="submit" loading={isSubmitting}>
            {t('account.password')}
          </Button>
        </Form>
      </form>
    </section>
  );
}
