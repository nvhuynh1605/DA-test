import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/auth-context';
import { API_URL } from '../lib/api';
import { queryKeys } from '../lib/query';
import { notificationService } from '../services/notifications';
import type { AppNotification } from '../types';

/** Số thông báo chưa đọc — tự làm mới mỗi phút và khi quay lại tab */
export function useUnreadNotifications() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...queryKeys.notifications(user?.id ?? ''), 'count'],
    queryFn: async () => (await notificationService.unreadCount()).count,
    enabled: Boolean(API_URL && user),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

/** Mở thông báo (đánh dấu đã đọc rồi tới trang liên quan) + đánh dấu tất cả đã đọc */
export function useNotificationActions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications(user?.id ?? '') });

  const markRead = useMutation({ mutationFn: notificationService.markRead, onSettled: refresh });
  const markAllRead = useMutation({ mutationFn: notificationService.markAllRead, onSettled: refresh });

  const open = (notification: AppNotification) => {
    if (!notification.read) markRead.mutate(notification.id);
    if (notification.link) navigate(notification.link);
  };

  return { open, markAllRead };
}
