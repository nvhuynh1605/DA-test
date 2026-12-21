import { useQuery } from '@tanstack/react-query';
import { Button, Empty, Pagination, Segmented, Skeleton } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NotificationList } from '../components/notifications/NotificationList';
import { CartReminderSetting } from '../components/notifications/CartReminderSetting';
import { PushSettings } from '../components/notifications/PushSettings';
import { LoadError } from '../components/ui/LoadError';
import { PageContainer } from '../components/ui/PageContainer';
import { useAuth } from '../contexts/auth-context';
import { useNotificationActions, useUnreadNotifications } from '../hooks/useNotifications';
import { queryKeys } from '../lib/query';
import { notificationService } from '../services/notifications';

const PAGE_SIZE = 15;

export function NotificationsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);
  const { data: unread = 0 } = useUnreadNotifications();
  const { open, markAllRead } = useNotificationActions();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...queryKeys.notifications(user?.id ?? ''), 'page', filter, page],
    queryFn: () => notificationService.list({ unread: filter === 'unread' || undefined, page, size: PAGE_SIZE }),
  });

  return (
    <PageContainer
      title={t('notifications.title')}
      extra={
        <Button disabled={unread === 0} loading={markAllRead.isPending} onClick={() => markAllRead.mutate()}>
          {t('notifications.markAllRead')}
        </Button>
      }
    >
      <PushSettings />
      <CartReminderSetting />
      <Segmented<'all' | 'unread'>
        className="mb-4"
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setPage(1);
        }}
        options={[
          { value: 'all', label: t('notifications.filter.all') },
          { value: 'unread', label: t('notifications.filter.unread', { count: unread }) },
        ]}
      />
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white">
        {isPending ? (
          <Skeleton active className="p-5" paragraph={{ rows: 6 }} />
        ) : isError ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : data.items.length === 0 ? (
          <Empty
            className="py-12"
            description={filter === 'unread' ? t('notifications.allRead') : t('notifications.empty')}
          />
        ) : (
          <NotificationList items={data.items} onOpen={open} />
        )}
      </div>
      {data && data.totalPages > 1 && (
        <Pagination
          className="mt-6 flex justify-center"
          current={page}
          pageSize={PAGE_SIZE}
          total={data.totalItems}
          onChange={setPage}
          showSizeChanger={false}
        />
      )}
    </PageContainer>
  );
}
