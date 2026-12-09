import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { ORDER_STATUS_COLOR } from '../../lib/order-status';
import type { OrderStatus } from '../../types';

export function OrderStatusTag({ status }: { status: OrderStatus }) {
  const { t } = useTranslation();
  return (
    <Tag color={ORDER_STATUS_COLOR[status]} className="m-0">
      {t(`orders.status.${status}`)}
    </Tag>
  );
}
