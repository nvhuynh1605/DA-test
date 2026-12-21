import { useEffect, useRef } from 'react';
import { DisconnectOutlined } from '@ant-design/icons';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { useOnline } from '../../hooks/usePwa';

/** Thanh báo mất mạng ở đáy màn hình; có mạng lại => báo + TanStack Query tự tải lại dữ liệu */
export function NetworkStatus() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const online = useOnline();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      void message.success(t('pwa.backOnline'));
    }
  }, [online, message, t]);

  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-[1100] flex items-center justify-center gap-2 bg-slate-900 px-4 py-3 text-center text-sm text-white shadow-lg"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <DisconnectOutlined aria-hidden />
      <span>{t('pwa.offline')}</span>
    </div>
  );
}
