/** API quản trị — chỉ tài khoản ADMIN */
import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type {
  AdminCategory,
  AdminCategoryPayload,
  AdminProduct,
  AdminProductPayload,
  AdminProductSearchParams,
  AdminStats,
  AdminUser,
  Order,
  OrderStatus,
  OrderSummary,
  Page,
  Role,
} from '../types';

export const adminService = {
  stats: () => apiRequest<AdminStats>('/admin/stats'),

  products: (params: AdminProductSearchParams) =>
    apiRequest<Page<AdminProduct>>(`/admin/products${toQueryString(params)}`),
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
  updateOrderStatus: (code: string, status: OrderStatus, reason?: string) =>
    apiSend<Order>('PATCH', `/admin/orders/${encodeURIComponent(code)}/status`, { status, reason: reason || null }),

  users: (params: { q?: string; role?: Role; page?: number; size?: number }) =>
    apiRequest<Page<AdminUser>>(`/admin/users${toQueryString(params)}`),
  changeRole: (id: string, role: Role) => apiSend<AdminUser>('PATCH', `/admin/users/${id}/role`, { role }),
};
