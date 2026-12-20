/** Thông báo đẩy trên trình duyệt (cần đăng nhập) */
import { apiRequest, apiSend } from '../lib/api';

export type PushConfig = { enabled: boolean; publicKey: string | null; subscriptions: number };

export const pushService = {
  config: () => apiRequest<PushConfig>('/account/push'),
  subscribe: (subscription: PushSubscriptionJSON) =>
    apiSend<PushConfig>('POST', '/account/push/subscriptions', subscription),
  unsubscribe: (endpoint: string) => apiSend<PushConfig>('DELETE', '/account/push/subscriptions', { endpoint }),
  test: () => apiSend<PushConfig>('POST', '/account/push/test'),
};
