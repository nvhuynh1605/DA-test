/**
 * Báo cáo quản trị — from/to: ngày đặt hàng yyyy-MM-dd (giờ Việt Nam, gồm cả 2 đầu)
 *   GET /admin/reports/overview   lãi lỗ kỳ này + kỳ trước + biểu đồ
 *   GET /admin/reports/products   xếp hạng sản phẩm + danh mục
 *   GET /admin/reports/customers  khách mới/quay lại, top khách, thanh toán, tỉnh/thành, mã giảm giá
 *   GET /admin/reports/inventory  giá trị tồn kho, sắp hết theo tốc độ bán, chậm bán
 *   GET /admin/reports/export     file Excel nhiều trang
 */
import { apiDownload, apiRequest, toQueryString } from '../lib/api';
import type {
  ReportCustomers,
  ReportGroupBy,
  ReportInventory,
  ReportOverview,
  ReportProductSort,
  ReportProducts,
} from '../types';

export type ReportRange = { from: string; to: string };

const BASE = '/admin/reports';

export const reportService = {
  overview: (params: ReportRange & { groupBy?: ReportGroupBy }) =>
    apiRequest<ReportOverview>(`${BASE}/overview${toQueryString(params)}`),
  products: (params: ReportRange & { sort?: ReportProductSort; limit?: number }) =>
    apiRequest<ReportProducts>(`${BASE}/products${toQueryString(params)}`),
  customers: (params: ReportRange) => apiRequest<ReportCustomers>(`${BASE}/customers${toQueryString(params)}`),
  inventory: (days: number) => apiRequest<ReportInventory>(`${BASE}/inventory${toQueryString({ days })}`),
  export: (params: ReportRange) =>
    apiDownload(`${BASE}/export${toQueryString(params)}`, `bao-cao-${params.from}-${params.to}.xlsx`),
};
