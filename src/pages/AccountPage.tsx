import { useMemo, useState } from 'react';
import {
  GiftOutlined,
  GoogleOutlined,
  LaptopOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Form, Input, Pagination, Popconfirm, Skeleton, Tooltip } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { AddressBook } from '../components/account/AddressBook';
import { ReferralCard } from '../components/account/ReferralCard';
import { TwoFactorSettings } from '../components/account/TwoFactorSettings';
import { MemberTierCard } from '../components/account/MemberTierCard';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { FormField } from '../components/ui/FormField';
import { PageContainer } from '../components/ui/PageContainer';
import { useAuth } from '../contexts/auth-context';
import { ApiError } from '../lib/api';
import { applyFieldErrors, getErrorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { googleLoginEnabled } from '../lib/google';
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
        <MemberTierCard />
        <LoyaltyPoints />
        <ReferralCard />
        <Sessions />
        <TwoFactorSettings />
        {googleLoginEnabled && <GoogleAccount />}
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
  const { user, replaceSession } = useAuth();
  // Tài khoản tạo bằng Google chưa có mật khẩu => chỉ đặt mật khẩu mới, không hỏi mật khẩu cũ
  const hasPassword = user?.hasPassword !== false;
  const schema = useMemo(() => createChangePasswordSchema(t, hasPassword), [t, hasPassword]);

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
      // Server đăng xuất mọi thiết bị khác và cấp token mới cho thiết bị này
      replaceSession(
        await accountService.changePassword({
          currentPassword: hasPassword ? currentPassword : undefined,
          newPassword,
        }),
      );
      reset();
      void message.success(t(hasPassword ? 'account.passwordChanged' : 'account.passwordSet'));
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
      <h2 className="mb-4 text-lg font-semibold text-slate-900">
        {t(hasPassword ? 'account.password' : 'account.setPassword')}
      </h2>
      {!hasPassword && <Alert type="info" showIcon title={t('account.setPasswordHint')} className="mb-4" />}
      <form onSubmit={onSubmit} noValidate>
        <Form component={false} layout="vertical" requiredMark={false}>
          {hasPassword && (
            <FormField control={control} name="currentPassword" label={t('account.currentPassword')}>
              {(field) => <Input.Password {...field} size="large" autoComplete="current-password" prefix={lockIcon} />}
            </FormField>
          )}
          <FormField control={control} name="newPassword" label={t('account.newPassword')}>
            {(field) => <Input.Password {...field} size="large" autoComplete="new-password" prefix={lockIcon} />}
          </FormField>
          <FormField control={control} name="confirmPassword" label={t('account.confirmNewPassword')}>
            {(field) => <Input.Password {...field} size="large" autoComplete="new-password" prefix={lockIcon} />}
          </FormField>
          <Button type="primary" size="large" htmlType="submit" loading={isSubmitting}>
            {t(hasPassword ? 'account.password' : 'account.setPassword')}
          </Button>
        </Form>
      </form>
    </section>
  );
}

/** Điểm thưởng: số dư, cách tích / dùng điểm, lịch sử cộng trừ */
function LoyaltyPoints() {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['account', 'points', page],
    queryFn: () => accountService.points(page, 5),
    placeholderData: (previous) => previous,
  });
  const info = query.data;
  if (info && !info.enabled) return null;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <GiftOutlined className="text-amber-500" aria-hidden />
        {t('points.title')}
      </h2>
      {query.isError ? (
        <Alert type="error" showIcon title={getErrorMessage(query.error, t)} />
      ) : !info ? (
        <Skeleton active paragraph={{ rows: 3 }} title={false} />
      ) : (
        <>
          <p className="text-3xl font-bold text-amber-600">
            {info.balance.toLocaleString(i18n.language)}{' '}
            <span className="text-base font-medium text-slate-500">{t('points.unit')}</span>
          </p>
          <p className="mb-4 text-sm text-slate-500">
            {t('points.howItWorks', {
              earnPer: formatPrice(info.earnPer),
              value: formatPrice(info.pointValue),
              percent: info.maxRedeemPercent,
            })}
          </p>
          {info.history.items.length === 0 ? (
            <p className="text-sm text-slate-400">{t('points.empty')}</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {info.history.items.map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-2">
                  <div>
                    <p className="text-slate-700">
                      {t(`points.type.${tx.type}`)}
                      {tx.orderCode && <span className="ml-1 font-mono text-xs text-slate-500">{tx.orderCode}</span>}
                    </p>
                    <p className="text-xs text-slate-400">{formatDateTime(tx.createdAt, i18n.language)}</p>
                  </div>
                  <span className={tx.points > 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                    {tx.points > 0 ? '+' : ''}
                    {tx.points.toLocaleString(i18n.language)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {info.history.totalPages > 1 && (
            <Pagination
              className="mt-3"
              size="small"
              align="end"
              current={page}
              pageSize={info.history.size}
              total={info.history.totalItems}
              onChange={setPage}
              showSizeChanger={false}
            />
          )}
        </>
      )}
    </section>
  );
}

/** Đăng xuất khỏi mọi thiết bị khác (thiết bị này nhận token mới, vẫn đăng nhập) */
function Sessions() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { replaceSession } = useAuth();
  const [loading, setLoading] = useState(false);

  const logoutOthers = async () => {
    setLoading(true);
    try {
      replaceSession(await accountService.logoutOtherDevices());
      void message.success(t('account.sessions.done'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <LaptopOutlined className="text-slate-500" aria-hidden />
        {t('account.sessions.title')}
      </h2>
      <p className="mb-4 text-sm text-slate-500">{t('account.sessions.hint')}</p>
      <Popconfirm
        title={t('account.sessions.confirm')}
        onConfirm={() => logoutOthers()}
        okText={t('account.sessions.action')}
        cancelText={t('common.actions.cancel')}
      >
        <Button loading={loading}>{t('account.sessions.action')}</Button>
      </Popconfirm>
    </section>
  );
}

/** Liên kết / bỏ liên kết tài khoản Google (chỉ hiện khi đã cấu hình VITE_GOOGLE_CLIENT_ID) */
function GoogleAccount() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { user, updateUser } = useAuth();
  const [unlinking, setUnlinking] = useState(false);
  const linked = Boolean(user?.googleLinked);
  const canUnlink = user?.hasPassword !== false;

  const link = async (credential: string) => {
    try {
      updateUser(await accountService.linkGoogle(credential));
      void message.success(t('account.google.linkedSuccess'));
    } catch (error) {
      void message.error({ content: getErrorMessage(error, t), duration: 6 });
    }
  };

  const unlink = async () => {
    setUnlinking(true);
    try {
      updateUser(await accountService.unlinkGoogle());
      void message.success(t('account.google.unlinked'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setUnlinking(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-900">
        <GoogleOutlined className="text-red-500" aria-hidden />
        {t('account.google.title')}
      </h2>
      <p className="mb-4 text-sm text-slate-500">{t(linked ? 'account.google.linked' : 'account.google.notLinked')}</p>
      {linked ? (
        canUnlink ? (
          <Popconfirm
            title={t('account.google.unlinkConfirm')}
            onConfirm={() => unlink()}
            okText={t('account.google.unlink')}
            cancelText={t('common.actions.cancel')}
          >
            <Button danger loading={unlinking}>
              {t('account.google.unlink')}
            </Button>
          </Popconfirm>
        ) : (
          <Tooltip title={t('account.google.needPassword')}>
            <Button danger disabled>
              {t('account.google.unlink')}
            </Button>
          </Tooltip>
        )
      ) : (
        <GoogleSignInButton text="continue_with" onCredential={(credential) => void link(credential)} />
      )}
    </section>
  );
}
