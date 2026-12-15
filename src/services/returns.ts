/** Đổi trả / hoàn tiền phía khách hàng */
import { apiRequest, apiSend, apiUpload, toQueryString } from '../lib/api';
import type { CreateReturnPayload, Page, ReturnEligibility, ReturnRequest } from '../types';

const orderPath = (code: string) => `/orders/${encodeURIComponent(code)}/returns`;

export const returnService = {
  /** Hạn đổi trả, số lượng còn đổi trả được, các yêu cầu đã gửi của 1 đơn */
  eligibility: (orderCode: string) => apiRequest<ReturnEligibility>(orderPath(orderCode)),

  create: (orderCode: string, payload: CreateReturnPayload) =>
    apiSend<ReturnRequest>('POST', orderPath(orderCode), payload),

  mine: (page = 1, size = 10) => apiRequest<Page<ReturnRequest>>(`/account/returns${toQueryString({ page, size })}`),

  cancel: (code: string, reason?: string) =>
    apiSend<ReturnRequest>('POST', `/account/returns/${encodeURIComponent(code)}/cancel`, { reason: reason || null }),

  /** Ảnh chụp sản phẩm lỗi / sai (JPEG/PNG/WebP ≤ 5 MB) */
  uploadImage: (file: File) => apiUpload<{ url: string }>('/account/uploads/return-images', file),
};
