import { ROUTES } from '../routes';
import type { Permission, User } from '../types';

/** Quyền cần để vào 1 trang quản trị: 1 quyền của nhân viên, hoặc 'ADMIN' = chỉ quản trị viên */
export type AdminAccess = Permission | 'ADMIN';

/**
 * Trang quản trị và quyền cần có — khớp phân quyền API ở backend (SecurityConfig).
 * Thứ tự = thứ tự ưu tiên khi chọn trang mở đầu cho nhân viên không xem được Tổng quan.
 */
export const ADMIN_SECTIONS: { path: string; access: AdminAccess }[] = [
  { path: ROUTES.admin, access: 'REPORTS' },
  { path: ROUTES.adminReports, access: 'REPORTS' },
  { path: ROUTES.adminOrders, access: 'ORDERS' },
  { path: ROUTES.adminProducts, access: 'PRODUCTS' },
  { path: ROUTES.adminInventory, access: 'INVENTORY' },
  { path: ROUTES.adminCategories, access: 'PRODUCTS' },
  { path: ROUTES.adminCoupons, access: 'PROMOTIONS' },
  { path: ROUTES.adminFlashSales, access: 'PROMOTIONS' },
  { path: ROUTES.adminBundles, access: 'PROMOTIONS' },
  { path: ROUTES.adminCartReminders, access: 'PROMOTIONS' },
  { path: ROUTES.adminReturns, access: 'RETURNS' },
  { path: ROUTES.adminQuestions, access: 'CONTENT' },
  { path: ROUTES.adminBanners, access: 'CONTENT' },
  { path: ROUTES.adminPayments, access: 'PAYMENTS' },
  { path: ROUTES.adminUsers, access: 'ADMIN' },
  { path: ROUTES.adminStaffRoles, access: 'ADMIN' },
  { path: ROUTES.adminAuditLogs, access: 'ADMIN' },
];

export function hasAdminAccess(user: User | null, access: AdminAccess) {
  if (user?.role === 'ADMIN') return true;
  if (user?.role !== 'STAFF' || access === 'ADMIN') return false;
  return (user.permissions ?? []).includes(access);
}

/** Trang quản trị chứa đường dẫn này (khớp dài nhất; Tổng quan chỉ khớp đúng /admin) */
export function adminSectionOf(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === ROUTES.admin) return ADMIN_SECTIONS[0];
  return ADMIN_SECTIONS.slice(1)
    .filter((section) => path === section.path || path.startsWith(`${section.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

/** Trang đầu tiên người này được vào (null = không có trang nào) */
export function firstAdminSection(user: User | null) {
  return ADMIN_SECTIONS.find((section) => hasAdminAccess(user, section.access))?.path ?? null;
}
