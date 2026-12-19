/** Thông báo trong ứng dụng + "Báo khi có hàng" (cần đăng nhập) */
import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type { AppNotification, Page, StockAlertStatus } from '../types';

export const notificationService = {
  list: (params: { unread?: boolean; page?: number; size?: number } = {}) =>
    apiRequest<Page<AppNotification>>(`/account/notifications${toQueryString(params)}`),
  unreadCount: () => apiRequest<{ count: number }>('/account/notifications/unread-count'),
  markRead: (id: string) => apiSend<void>('POST', `/account/notifications/${id}/read`),
  markAllRead: () => apiSend<void>('POST', '/account/notifications/read-all'),

  stockAlerts: (productId: string) =>
    apiRequest<StockAlertStatus>(`/account/stock-alerts${toQueryString({ productId })}`),
  subscribeStock: (productId: string, variantId?: string | null) =>
    apiSend<StockAlertStatus>('POST', '/account/stock-alerts', { productId, variantId: variantId ?? null }),
  unsubscribeStock: (productId: string, variantId?: string | null) =>
    apiSend<StockAlertStatus>(
      'DELETE',
      `/account/stock-alerts${toQueryString({ productId, variantId: variantId ?? undefined })}`,
    ),
};
