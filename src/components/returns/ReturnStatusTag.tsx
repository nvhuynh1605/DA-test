import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import type { ReturnStatus } from '../../types';

const RETURN_STATUS_COLOR: Record<ReturnStatus, string> = {
  REQUESTED: 'gold',
  APPROVED: 'blue',
  RECEIVED: 'cyan',
  COMPLETED: 'green',
  REJECTED: 'red',
  CANCELLED: 'default',
};

export function ReturnStatusTag({ status }: { status: ReturnStatus }) {
  const { t } = useTranslation();
  return (
    <Tag color={RETURN_STATUS_COLOR[status]} className="m-0">
      {t(`returns.status.${status}`)}
    </Tag>
  );
}
