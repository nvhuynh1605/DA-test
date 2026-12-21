/** API quản trị — chỉ tài khoản ADMIN */
import { apiDownload, apiRequest, apiSend, apiUpload, toQueryString } from '../lib/api';
import type {
  AdminBanner,
  AdminBundle,
  BundlePayload,
  CartReminderRow,
  CartReminderSettings,
  CartReminderSettingsPayload,
  CartReminderStats,
  BannerPayload,
  BannerPlacement,
  ProductImportResult,
  AdminCategory,
  AdminCategoryPayload,
  AdminCoupon,
  AdminCouponPayload,
  AdminFlashSale,
  AdminFlashSaleSummary,
  AdminProduct,
  AdminProductPayload,
  AdminProductSearchParams,
  AdminStats,
  AdminUser,
  FlashSalePayload,
  FlashSaleStatus,
  Order,
  OrderStatus,
  OrderSummary,
  Page,
  PaymentResult,
  PaymentSettings,
  PaymentTransaction,
  RevenueGroupBy,
  ReturnRequest,
  ReturnStatus,
  RevenueReport,
  Role,
  UpdateReturnStatusPayload,
} from '../types';

export const adminService = {
  returns: (params: { status?: ReturnStatus; keyword?: string; page?: number; size?: number }) =>
    apiRequest<Page<ReturnRequest>>(`/admin/returns${toQueryString(params)}`),
  returnDetail: (code: string) => apiRequest<ReturnRequest>(`/admin/returns/${encodeURIComponent(code)}`),
  /** Số yêu cầu đổi trả đang chờ duyệt (badge trên menu) */
  pendingReturns: () => apiRequest<number>('/admin/returns/pending-count'),
  updateReturnStatus: (code: string, payload: UpdateReturnStatusPayload) =>
    apiSend<ReturnRequest>('PATCH', `/admin/returns/${encodeURIComponent(code)}/status`, payload),

  stats: () => apiRequest<AdminStats>('/admin/stats'),
  revenue: (params: { from?: string; to?: string; groupBy: RevenueGroupBy }) =>
    apiRequest<RevenueReport>(`/admin/stats/revenue${toQueryString(params)}`),

  products: (params: AdminProductSearchParams) =>
    apiRequest<Page<AdminProduct>>(`/admin/products${toQueryString(params)}`),
  /** Xuất sản phẩm ra Excel (cùng bộ lọc với danh sách) — sửa rồi nhập lại được */
  exportProducts: (params: { q?: string; categoryId?: string; active?: boolean }) =>
    apiDownload(`/admin/products/export${toQueryString(params)}`, 'san-pham.xlsx'),
  productImportTemplate: () => apiDownload('/admin/products/import/template', 'mau-nhap-san-pham.xlsx'),
  /** Nhập sản phẩm từ Excel: dryRun = chỉ xem trước; áp dụng chỉ khi không có dòng lỗi (tất cả hoặc không) */
  importProducts: (file: File, dryRun: boolean) =>
    apiUpload<ProductImportResult>(`/admin/products/import?dryRun=${dryRun}`, file),
  /** Tải ảnh sản phẩm (JPEG/PNG/WebP ≤ 5 MB) => đường dẫn để gắn vào sản phẩm */
  uploadImage: (file: File) => apiUpload<{ url: string }>('/admin/uploads/images', file),

  // Banner trang chủ (quyền CONTENT)
  banners: () => apiRequest<AdminBanner[]>('/admin/banners'),
  createBanner: (payload: BannerPayload) => apiSend<AdminBanner>('POST', '/admin/banners', payload),
  updateBanner: (id: string, payload: BannerPayload) => apiSend<AdminBanner>('PUT', `/admin/banners/${id}`, payload),
  deleteBanner: (id: string) => apiSend<void>('DELETE', `/admin/banners/${id}`),
  reorderBanners: (placement: BannerPlacement, ids: string[]) =>
    apiSend<AdminBanner[]>('PUT', '/admin/banners/order', { placement, ids }),
  uploadBannerImage: (file: File) => apiUpload<{ url: string }>('/admin/banners/images', file),
  createProduct: (payload: AdminProductPayload) => apiSend<AdminProduct>('POST', '/admin/products', payload),
  updateProduct: (id: string, payload: AdminProductPayload) =>
    apiSend<AdminProduct>('PUT', `/admin/products/${id}`, payload),
  deleteProduct: (id: string) => apiSend<void>('DELETE', `/admin/products/${id}`),

  categories: () => apiRequest<AdminCategory[]>('/admin/categories'),
  createCategory: (payload: AdminCategoryPayload) => apiSend<AdminCategory>('POST', '/admin/categories', payload),
  updateCategory: (id: string, payload: AdminCategoryPayload) =>
    apiSend<AdminCategory>('PUT', `/admin/categories/${id}`, payload),
  deleteCategory: (id: string) => apiSend<void>('DELETE', `/admin/categories/${id}`),

  orders: (params: { status?: OrderStatus; q?: string; page?: number; size?: number }) =>
    apiRequest<Page<OrderSummary>>(`/admin/orders${toQueryString(params)}`),
  order: (code: string) => apiRequest<Order>(`/admin/orders/${encodeURIComponent(code)}`),
  /** Tải file Excel đơn hàng (cùng bộ lọc với danh sách + khoảng ngày đặt yyyy-MM-dd) */
  exportOrders: (params: { status?: OrderStatus; q?: string; from?: string; to?: string }) =>
    apiDownload(`/admin/orders/export${toQueryString(params)}`, 'don-hang.xlsx'),
  updateOrderStatus: (code: string, status: OrderStatus, reason?: string) =>
    apiSend<Order>('PATCH', `/admin/orders/${encodeURIComponent(code)}/status`, { status, reason: reason || null }),

  users: (params: { q?: string; role?: Role; page?: number; size?: number }) =>
    apiRequest<Page<AdminUser>>(`/admin/users${toQueryString(params)}`),
  /** staffRoleId: bắt buộc khi role = STAFF */
  /** Tắt xác thực 2 lớp của người dùng mất điện thoại */
  resetTwoFactor: (id: string) => apiSend<void>('POST', `/admin/users/${id}/2fa/reset`),
  changeRole: (id: string, role: Role, staffRoleId?: string | null) =>
    apiSend<AdminUser>('PATCH', `/admin/users/${id}/role`, {
      role,
      staffRoleId: role === 'STAFF' ? staffRoleId : null,
    }),

  coupons: (params: { q?: string; page?: number; size?: number }) =>
    apiRequest<Page<AdminCoupon>>(`/admin/coupons${toQueryString(params)}`),
  createCoupon: (payload: AdminCouponPayload) => apiSend<AdminCoupon>('POST', '/admin/coupons', payload),
  updateCoupon: (id: string, payload: AdminCouponPayload) =>
    apiSend<AdminCoupon>('PUT', `/admin/coupons/${id}`, payload),
  deleteCoupon: (id: string) => apiSend<void>('DELETE', `/admin/coupons/${id}`),

  cartReminderSettings: () => apiRequest<CartReminderSettings>('/admin/cart-reminders/settings'),
  updateCartReminderSettings: (payload: CartReminderSettingsPayload) =>
    apiSend<CartReminderSettings>('PUT', '/admin/cart-reminders/settings', payload),
  cartReminderStats: (days: number) => apiRequest<CartReminderStats>(`/admin/cart-reminders/stats?days=${days}`),
  cartReminders: (params: { page?: number; size?: number }) =>
    apiRequest<Page<CartReminderRow>>(`/admin/cart-reminders${toQueryString(params)}`),
  runCartReminders: () => apiSend<{ sent: number }>('POST', '/admin/cart-reminders/run'),

  flashSales: (params: { status?: FlashSaleStatus; page?: number; size?: number }) =>
    apiRequest<Page<AdminFlashSaleSummary>>(`/admin/flash-sales${toQueryString(params)}`),
  flashSale: (id: string) => apiRequest<AdminFlashSale>(`/admin/flash-sales/${id}`),
  createFlashSale: (payload: FlashSalePayload) => apiSend<AdminFlashSale>('POST', '/admin/flash-sales', payload),
  updateFlashSale: (id: string, payload: FlashSalePayload) =>
    apiSend<AdminFlashSale>('PUT', `/admin/flash-sales/${id}`, payload),
  /** Kết thúc sớm flash sale đang diễn ra */
  endFlashSale: (id: string) => apiSend<AdminFlashSale>('POST', `/admin/flash-sales/${id}/end`),
  deleteFlashSale: (id: string) => apiSend<void>('DELETE', `/admin/flash-sales/${id}`),

  // Mua kèm giảm giá (quyền PROMOTIONS)
  bundles: () => apiRequest<AdminBundle[]>('/admin/bundles'),
  createBundle: (payload: BundlePayload) => apiSend<AdminBundle>('POST', '/admin/bundles', payload),
  updateBundle: (id: string, payload: BundlePayload) => apiSend<AdminBundle>('PUT', `/admin/bundles/${id}`, payload),
  setBundleActive: (id: string, active: boolean) =>
    apiSend<AdminBundle>('PATCH', `/admin/bundles/${id}/active`, { active }),
  deleteBundle: (id: string) => apiSend<void>('DELETE', `/admin/bundles/${id}`),

  payments: (params: { result?: PaymentResult; page?: number; size?: number }) =>
    apiRequest<Page<PaymentTransaction>>(`/admin/payments${toQueryString(params)}`),
  paymentSettings: () => apiRequest<PaymentSettings>('/admin/payments/settings'),
};
