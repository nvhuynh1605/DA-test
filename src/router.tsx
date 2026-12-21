import { createBrowserRouter, type RouteObject } from 'react-router';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { ROUTES } from './routes';

/**
 * Trang chủ được tải ngay (quan trọng nhất cho tốc độ).
 * Các trang khác tải lười (lazy) => bundle trang chủ không chứa antd Form/Table, zod...
 * Mỗi trang lazy trả về { Component } theo chuẩn của React Router.
 */
const guards = () => import('./components/auth/guards');

/** Cần backend + đăng nhập (đơn hàng, thanh toán, tài khoản) */
const requireAccount = (children: RouteObject[]): RouteObject => ({
  lazy: async () => ({ Component: (await guards()).RequireApi }),
  children: [{ lazy: async () => ({ Component: (await guards()).RequireAuth }), children }],
});

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: ROUTES.products,
        lazy: async () => ({ Component: (await import('./pages/ProductsPage')).ProductsPage }),
      },
      {
        path: `${ROUTES.products}/:slug`,
        lazy: async () => ({ Component: (await import('./pages/ProductDetailPage')).ProductDetailPage }),
      },
      {
        path: ROUTES.cart,
        lazy: async () => ({ Component: (await import('./pages/CartPage')).CartPage }),
      },
      requireAccount([
        {
          path: ROUTES.checkout,
          lazy: async () => ({ Component: (await import('./pages/CheckoutPage')).CheckoutPage }),
        },
        {
          path: ROUTES.orders,
          lazy: async () => ({ Component: (await import('./pages/OrdersPage')).OrdersPage }),
        },
        {
          path: `${ROUTES.orders}/:code`,
          lazy: async () => ({ Component: (await import('./pages/OrderDetailPage')).OrderDetailPage }),
        },
        {
          path: ROUTES.account,
          lazy: async () => ({ Component: (await import('./pages/AccountPage')).AccountPage }),
        },
        {
          path: ROUTES.wishlist,
          lazy: async () => ({ Component: (await import('./pages/WishlistPage')).WishlistPage }),
        },
        {
          path: ROUTES.notifications,
          lazy: async () => ({ Component: (await import('./pages/NotificationsPage')).NotificationsPage }),
        },
      ]),
      {
        path: ROUTES.vouchers,
        lazy: async () => ({ Component: (await import('./pages/VouchersPage')).VouchersPage }),
      },
      {
        path: '/policies/:topic',
        lazy: async () => ({ Component: (await import('./pages/PolicyPage')).PolicyPage }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('./pages/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
  {
    lazy: async () => ({ Component: (await import('./layouts/AuthLayout')).AuthLayout }),
    children: [
      {
        path: ROUTES.login,
        lazy: async () => ({ Component: (await import('./pages/LoginPage')).LoginPage }),
      },
      {
        path: ROUTES.register,
        lazy: async () => ({ Component: (await import('./pages/RegisterPage')).RegisterPage }),
      },
      {
        path: ROUTES.forgotPassword,
        lazy: async () => ({ Component: (await import('./pages/ForgotPasswordPage')).ForgotPasswordPage }),
      },
      {
        path: ROUTES.resetPassword,
        lazy: async () => ({ Component: (await import('./pages/ResetPasswordPage')).ResetPasswordPage }),
      },
    ],
  },
  // Trang quản trị: cần backend + đăng nhập + là ADMIN / nhân viên (quyền từng trang: lib/admin-access.ts)
  {
    path: ROUTES.admin,
    ...requireAccount([
      {
        lazy: async () => ({ Component: (await guards()).RequireAdmin }),
        children: [
          {
            // Trang in: không có khung quản trị (menu, header)
            path: 'orders/:code/print',
            lazy: async () => ({
              Component: (await import('./pages/admin/AdminOrderPrintPage')).AdminOrderPrintPage,
            }),
          },
          {
            lazy: async () => ({ Component: (await import('./layouts/AdminLayout')).AdminLayout }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminDashboardPage')).AdminDashboardPage,
                }),
              },
              {
                path: 'orders',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminOrdersPage')).AdminOrdersPage }),
              },
              {
                path: 'products',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminProductsPage')).AdminProductsPage }),
              },
              {
                path: 'categories',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminCategoriesPage')).AdminCategoriesPage,
                }),
              },
              {
                path: 'coupons',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminCouponsPage')).AdminCouponsPage }),
              },
              {
                path: 'payments',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminPaymentsPage')).AdminPaymentsPage }),
              },
              {
                path: 'flash-sales',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminFlashSalesPage')).AdminFlashSalesPage,
                }),
              },
              {
                path: 'returns',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminReturnsPage')).AdminReturnsPage }),
              },
              {
                path: 'reports',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminReportsPage')).AdminReportsPage }),
              },
              {
                path: 'inventory',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminInventoryPage')).AdminInventoryPage,
                }),
              },
              {
                path: 'questions',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminQuestionsPage')).AdminQuestionsPage,
                }),
              },
              {
                path: 'bundles',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminBundlesPage')).AdminBundlesPage }),
              },
              {
                path: 'cart-reminders',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminCartRemindersPage')).AdminCartRemindersPage,
                }),
              },
              {
                path: 'banners',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminBannersPage')).AdminBannersPage }),
              },
              {
                path: 'users',
                lazy: async () => ({ Component: (await import('./pages/admin/AdminUsersPage')).AdminUsersPage }),
              },
              {
                path: 'staff-roles',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminStaffRolesPage')).AdminStaffRolesPage,
                }),
              },
              {
                path: 'audit-logs',
                lazy: async () => ({
                  Component: (await import('./pages/admin/AdminAuditLogsPage')).AdminAuditLogsPage,
                }),
              },
            ],
          },
        ],
      },
    ]),
  },
]);
