import { BellOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Empty, Popover, Spin } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { useNotificationActions, useUnreadNotifications } from '../../hooks/useNotifications';
import { API_URL } from '../../lib/api';
import { queryKeys } from '../../lib/query';
import { ROUTES } from '../../routes';
import { notificationService } from '../../services/notifications';
import { NotificationList } from '../notifications/NotificationList';

/** Chuông thông báo trên header (chỉ khi đã đăng nhập và có backend) */
export function NotificationBell() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { data: unread = 0 } = useUnreadNotifications();
  const { open: openNotification, markAllRead } = useNotificationActions();

  const latest = useQuery({
    queryKey: [...queryKeys.notifications(user?.id ?? ''), 'latest'],
    queryFn: () => notificationService.list({ size: 8 }),
    enabled: open,
  });

  if (!API_URL || !user) return null;
  const items = latest.data?.items ?? [];

  const content = (
    <div className="w-[min(22rem,calc(100vw-2rem))]">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 pb-2">
        <span className="font-semibold text-slate-900">{t('notifications.title')}</span>
        <Button
          type="link"
          size="small"
          className="!px-0"
          disabled={unread === 0}
          loading={markAllRead.isPending}
          onClick={() => markAllRead.mutate()}
        >
          {t('notifications.markAllRead')}
        </Button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto">
        {latest.isPending ? (
          <div className="flex justify-center py-8">
            <Spin />
          </div>
        ) : items.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('notifications.empty')} className="py-6" />
        ) : (
          <NotificationList
            compact
            items={items}
            onOpen={(n) => {
              setOpen(false);
              openNotification(n);
            }}
          />
        )}
      </div>
      <div className="border-t border-slate-100 pt-2 text-center">
        <Link to={ROUTES.notifications} onClick={() => setOpen(false)} className="text-sm font-medium">
          {t('notifications.viewAll')}
        </Link>
      </div>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      arrow={false}
      styles={{ container: { padding: '12px 0' } }}
    >
      <Badge count={unread} size="small" offset={[-4, 4]} overflowCount={99}>
        <Button
          type="text"
          shape="circle"
          size="large"
          icon={<BellOutlined className="text-xl" />}
          aria-label={t('notifications.bellLabel', { count: unread })}
          aria-expanded={open}
        />
      </Badge>
    </Popover>
  );
}
