import type { OrderStatus } from '../types';

/** Màu Tag antd cho từng trạng thái đơn */
export const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
  PENDING: 'gold',
  CONFIRMED: 'blue',
  SHIPPING: 'cyan',
  DELIVERED: 'green',
  CANCELLED: 'default',
};

/** Các bước hiển thị trên thanh tiến trình (không gồm CANCELLED) */
export const ORDER_FLOW: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED'];

/** Trạng thái tiếp theo hợp lệ — khớp với OrderStatus.nextStatuses() ở backend */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPING', 'CANCELLED'],
  SHIPPING: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};
