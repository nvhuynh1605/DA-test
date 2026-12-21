import { DownloadOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { useInstallPrompt } from '../../hooks/usePwa';

/** Nút "Cài ứng dụng" — chỉ hiện khi trình duyệt cho phép cài (Chrome / Edge, chưa cài) */
export function InstallAppButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { canInstall, install } = useInstallPrompt();
  if (!canInstall) return null;

  return (
    <Button
      ghost
      icon={<DownloadOutlined />}
      className={className}
      onClick={() =>
        void install().then((accepted) => {
          if (accepted) void message.success(t('pwa.installed'));
        })
      }
    >
      {t('pwa.install')}
    </Button>
  );
}
