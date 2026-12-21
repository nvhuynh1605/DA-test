import { useSyncExternalStore } from 'react';
import { installPromptStore } from '../lib/pwa';

/** Trình duyệt cho phép cài cửa hàng thành ứng dụng => canInstall; install() mở hộp thoại cài */
export function useInstallPrompt() {
  const event = useSyncExternalStore(installPromptStore.subscribe, installPromptStore.get, () => null);
  return { canInstall: event !== null, install: installPromptStore.prompt };
}

const subscribeOnline = (listener: () => void) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

/** Trạng thái mạng của thiết bị (navigator.onLine) */
export function useOnline() {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}
