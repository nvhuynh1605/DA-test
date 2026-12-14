import { useEffect, useRef, useState } from 'react';
import { Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import { GOOGLE_CLIENT_ID, loadGoogleIdentity, type GoogleButtonText } from '../../lib/google';

type GoogleSignInButtonProps = {
  /** Nhận ID token Google trả về sau khi người dùng chọn tài khoản */
  onCredential: (credential: string) => void;
  text?: GoogleButtonText;
};

/** Nút "Đăng nhập bằng Google" do Google vẽ (theo ngôn ngữ đang chọn), rộng theo khung chứa (200–400px) */
export function GoogleSignInButton({ onCredential, text = 'continue_with' }: GoogleSignInButtonProps) {
  const { t, i18n } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Google giữ callback đầu tiên => luôn gọi qua ref để dùng hàm mới nhất
  const callback = useRef(onCredential);
  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGoogleIdentity()
      .then((google) => {
        const el = container.current;
        if (cancelled || !el) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID!,
          callback: (response) => callback.current(response.credential),
          ux_mode: 'popup',
        });
        el.replaceChildren();
        google.renderButton(el, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          logo_alignment: 'center',
          text,
          locale: i18n.language,
          width: Math.round(Math.min(400, Math.max(200, el.clientWidth))),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [text, i18n.language]);

  if (failed) return <Alert type="warning" showIcon title={t('auth.google.loadFailed')} />;
  return <div ref={container} className="flex min-h-10 w-full justify-center" />;
}
