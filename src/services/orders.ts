import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type { Order, OrderSummary, Page, PlaceOrderPayload, Quote } from '../types';

export const orderService = {
  /** Xem trước tổng tiền (phí ship, mã giảm giá, điểm thưởng) */
  quote: (couponCode?: string, usePoints = false) =>
    apiSend<Quote>('POST', '/orders/quote', { couponCode: couponCode || null, usePoints }),

  place: (payload: PlaceOrderPayload) => apiSend<Order>('POST', '/orders', payload),

  list: (page = 1, size = 10) => apiRequest<Page<OrderSummary>>(`/orders${toQueryString({ page, size })}`),

  get: (code: string) => apiRequest<Order>(`/orders/${encodeURIComponent(code)}`),

  cancel: (code: string, reason?: string) =>
    apiSend<Order>('POST', `/orders/${encodeURIComponent(code)}/cancel`, { reason: reason || null }),
};
