/**
 * Kho hàng (quản trị)
 *   GET  /admin/inventory/units              tồn kho theo đơn vị (?keyword=&lowOnly=&page=&size=)
 *   GET  /admin/inventory/low-stock-count    số đơn vị sắp hết hàng
 *   GET  /admin/inventory/receipts[/{code}]  phiếu nhập
 *   POST /admin/inventory/receipts           tạo phiếu nhập
 *   POST /admin/inventory/adjustments        kiểm kê
 *   GET  /admin/inventory/movements          lịch sử kho (?productId=&type=&reference=&page=&size=)
 */
import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type {
  Page,
  StockAdjustmentPayload,
  StockMovement,
  StockMovementType,
  StockReceipt,
  StockReceiptPayload,
  StockUnit,
} from '../types';

const BASE = '/admin/inventory';

export const inventoryService = {
  units: (params: { keyword?: string; lowOnly?: boolean; page?: number; size?: number }) =>
    apiRequest<Page<StockUnit>>(`${BASE}/units${toQueryString(params)}`),
  lowStockCount: () => apiRequest<number>(`${BASE}/low-stock-count`),
  receipts: (params: { keyword?: string; page?: number; size?: number }) =>
    apiRequest<Page<StockReceipt>>(`${BASE}/receipts${toQueryString(params)}`),
  receipt: (code: string) => apiRequest<StockReceipt>(`${BASE}/receipts/${encodeURIComponent(code)}`),
  createReceipt: (payload: StockReceiptPayload) => apiSend<StockReceipt>('POST', `${BASE}/receipts`, payload),
  adjust: (payload: StockAdjustmentPayload) => apiSend<StockUnit>('POST', `${BASE}/adjustments`, payload),
  movements: (params: {
    productId?: string;
    type?: StockMovementType;
    reference?: string;
    page?: number;
    size?: number;
  }) => apiRequest<Page<StockMovement>>(`${BASE}/movements${toQueryString(params)}`),
};
