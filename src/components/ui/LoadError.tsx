import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { getErrorMessage } from '../../lib/errors';

/** Hiển thị khi tải dữ liệu thất bại, kèm nút thử lại */
export function LoadError({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <Result
      status="warning"
      title={t('common.loadError')}
      subTitle={error ? getErrorMessage(error, t) : undefined}
      extra={onRetry && <Button onClick={onRetry}>{t('common.actions.retry')}</Button>}
    />
  );
}
