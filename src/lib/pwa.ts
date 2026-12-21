/**
 * PWA phía trình duyệt: đăng ký service worker (bản build) và giữ sự kiện "beforeinstallprompt"
 * để hiện nút "Cài ứng dụng" của riêng cửa hàng (xem hooks/usePwa.ts).
 */

export type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const SW_URL = '/sw.js';

let installEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const installPromptStore = {
  get: () => installEvent,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Mở hộp thoại cài của trình duyệt (chỉ dùng được 1 lần cho mỗi sự kiện) */
  async prompt() {
    const event = installEvent;
    if (!event) return false;
    installEvent = null;
    emit();
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === 'accepted';
  },
};

/** Gọi 1 lần lúc khởi động (main.tsx) — sự kiện cài đặt bắn ra rất sớm, trước khi trang kịp vẽ nút */
export function setupPwa() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // tự hiện nút trong trang thay cho thanh gợi ý mặc định của Chrome
    installEvent = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    emit();
  });

  // Chỉ bản build mới lưu cache offline; khi dev, service worker chỉ được đăng ký lúc bật thông báo đẩy
  if (import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator) {
    const register = () => void navigator.serviceWorker.register(SW_URL).catch(() => undefined);
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }
}

/** Đang chạy như ứng dụng đã cài (mở từ màn hình chính) */
export function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
