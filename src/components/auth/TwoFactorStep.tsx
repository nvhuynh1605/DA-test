import { useState } from 'react';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { App, Button, Input } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { ApiError } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { AuthHeading } from './AuthHeading';

/**
 * Bước 2 khi đăng nhập (tài khoản bật xác thực 2 lớp): mã 6 số trong app xác thực, hoặc 1 mã khôi phục.
 * Thành công => AuthLayout tự chuyển về trang trước đó.
 */
export function TwoFactorStep() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { completeTwoFactor, cancelTwoFactor } = useAuth();
  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const ready = useRecovery ? code.replace(/[\s-]/g, '').length === 10 : /^\d{6}$/.test(code);

  const submit = async (value = code) => {
    setSubmitting(true);
    try {
      await completeTwoFactor(value);
      void message.success(t('auth.login.success'));
    } catch (error) {
      void message.error(getErrorMessage(error, t));
      // Hết hạn / sai quá nhiều lần => quay lại nhập mật khẩu
      if (error instanceof ApiError && error.code === 'LOGIN_CHALLENGE_EXPIRED') cancelTwoFactor();
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-2xl text-brand-600">
        <SafetyCertificateOutlined />
      </div>
      <AuthHeading
        title={t('auth.twoFactor.title')}
        subtitle={useRecovery ? t('auth.twoFactor.recoveryHint') : t('auth.twoFactor.hint')}
      />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) void submit();
        }}
      >
        <Input
          key={useRecovery ? 'recovery' : 'totp'}
          autoFocus
          size="large"
          value={code}
          onChange={(e) => {
            const next = useRecovery ? e.target.value.toUpperCase() : e.target.value.replace(/\D/g, '').slice(0, 6);
            setCode(next);
            // Đủ 6 số => gửi luôn
            if (!useRecovery && next.length === 6 && !submitting) void submit(next);
          }}
          inputMode={useRecovery ? 'text' : 'numeric'}
          autoComplete="one-time-code"
          maxLength={useRecovery ? 11 : 6}
          placeholder={useRecovery ? 'XXXXX-XXXXX' : '123456'}
          aria-label={useRecovery ? t('auth.twoFactor.recoveryLabel') : t('auth.twoFactor.codeLabel')}
          className="text-center font-mono text-xl tracking-[0.3em]"
        />
        <Button
          type="primary"
          size="large"
          htmlType="submit"
          block
          loading={submitting}
          disabled={!ready}
          className="mt-4"
        >
          {t('auth.twoFactor.submit')}
        </Button>
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Button
          type="link"
          className="px-0"
          onClick={() => {
            setUseRecovery((v) => !v);
            setCode('');
          }}
        >
          {useRecovery ? t('auth.twoFactor.useApp') : t('auth.twoFactor.useRecovery')}
        </Button>
        <Button type="link" className="px-0" onClick={cancelTwoFactor}>
          {t('auth.twoFactor.back')}
        </Button>
      </div>
    </>
  );
}
