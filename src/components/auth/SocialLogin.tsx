import { App, Divider } from 'antd';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/auth-context';
import { getErrorMessage } from '../../lib/errors';
import { googleLoginEnabled } from '../../lib/google';
import { GoogleSignInButton } from './GoogleSignInButton';

/** Đăng nhập / đăng ký bằng Google. Ẩn hẳn khi chưa cấu hình VITE_GOOGLE_CLIENT_ID. */
export function SocialLogin({ mode = 'login' }: { mode?: 'login' | 'register' }) {
  if (!googleLoginEnabled) return null;
  return <GoogleLogin mode={mode} />;
}

function GoogleLogin({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { loginWithGoogle } = useAuth();

  // Thành công => AuthLayout tự chuyển hướng về trang trước đó (như đăng nhập bằng mật khẩu)
  const onCredential = async (credential: string) => {
    try {
      await loginWithGoogle(credential);
      void message.success(t('auth.login.success'));
    } catch (error) {
      // vd: email đã có tài khoản chưa liên kết Google => backend hướng dẫn cách liên kết
      void message.error({ content: getErrorMessage(error, t), duration: 8 });
    }
  };

  return (
    <>
      <Divider plain className="my-6 text-sm text-slate-400">
        {t('auth.orContinue')}
      </Divider>
      <GoogleSignInButton
        text={mode === 'register' ? 'signup_with' : 'continue_with'}
        onCredential={(credential) => void onCredential(credential)}
      />
    </>
  );
}
