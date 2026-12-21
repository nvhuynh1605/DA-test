import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type { Order, OrderSummary, Page, PlaceOrderPayload, Quote, ReorderResult } from '../types';

export const orderService = {
  /** Xem trước tổng tiền (phí ship, mã giảm giá, điểm thưởng) */
  /** provinceCode: tỉnh/thành nhận hàng để tính phí ship (bỏ trống => shippingPending) */
  quote: (couponCode?: string, usePoints = false, provinceCode?: number) =>
    apiSend<Quote>('POST', '/orders/quote', {
      couponCode: couponCode || null,
      usePoints,
      provinceCode: provinceCode ?? null,
    }),

  place: (payload: PlaceOrderPayload) => apiSend<Order>('POST', '/orders', payload),

  list: (page = 1, size = 10) => apiRequest<Page<OrderSummary>>(`/orders${toQueryString({ page, size })}`),

  get: (code: string) => apiRequest<Order>(`/orders/${encodeURIComponent(code)}`),

  cancel: (code: string, reason?: string) =>
    apiSend<Order>('POST', `/orders/${encodeURIComponent(code)}/cancel`, { reason: reason || null }),

  /** Mua lại: thêm các sản phẩm của đơn vào giỏ hàng */
  reorder: (code: string) => apiSend<ReorderResult>('POST', `/orders/${encodeURIComponent(code)}/reorder`),
};
