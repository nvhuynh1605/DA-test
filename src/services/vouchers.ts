/** Mã giảm giá cho khách lưu, ví voucher, hạng thành viên. Chưa có VITE_API_URL => không có voucher. */
import { API_URL, apiRequest, apiSend } from '../lib/api';
import type { TierStatus, Voucher } from '../types';

export const voucherService = {
  /** Mã đang cho lưu (công khai) */
  async collectible(): Promise<Voucher[]> {
    if (!API_URL) return [];
    return apiRequest<Voucher[]>('/vouchers');
  },
  /** Ví của tôi: dùng được trước, kèm `state` */
  wallet: () => apiRequest<Voucher[]>('/account/vouchers'),
  savedIds: () => apiRequest<string[]>('/account/vouchers/ids'),
  save: (id: string) => apiSend<void>('PUT', `/account/vouchers/${id}`),
  remove: (id: string) => apiSend<void>('DELETE', `/account/vouchers/${id}`),
  tier: () => apiRequest<TierStatus>('/account/tier'),
};
