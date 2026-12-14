/**
 * Đăng nhập bằng Google qua Google Identity Services (nút chính chủ của Google, mở cửa sổ popup).
 * Google trả về một ID token ("credential"); frontend gửi nó cho backend (POST /auth/google) để kiểm tra.
 *
 * Bật: đặt VITE_GOOGLE_CLIENT_ID (cùng Client ID với GOOGLE_CLIENT_ID của backend) trong file .env.
 * Không đặt => ẩn nút Google.
 */
import { API_URL } from './api';

export const GOOGLE_CLIENT_ID: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID || undefined;

/** Đăng nhập Google cần cả Client ID lẫn backend (chế độ mock không dùng được) */
export const googleLoginEnabled = Boolean(GOOGLE_CLIENT_ID && API_URL);

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

type CredentialResponse = { credential: string };

export type GoogleButtonText = 'signin_with' | 'signup_with' | 'continue_with';

type GoogleIdentity = {
  initialize(config: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon';
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      text?: GoogleButtonText;
      shape?: 'rectangular' | 'pill';
      logo_alignment?: 'left' | 'center';
      width?: number;
      locale?: string;
    },
  ): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

let loading: Promise<GoogleIdentity> | null = null;

/** Tải script của Google một lần duy nhất cho cả trang */
export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () =>
      window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google SDK'));
    script.onerror = () => {
      loading = null; // cho phép thử lại ở lần hiển thị sau
      script.remove();
      reject(new Error('Không tải được Google SDK'));
    };
    document.head.appendChild(script);
  });
  return loading;
}
