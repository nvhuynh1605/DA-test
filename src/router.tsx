import { createBrowserRouter } from 'react-router';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { ROUTES } from './routes';

/**
 * Trang chủ được tải ngay (quan trọng nhất cho tốc độ).
 * Các trang khác tải lười (lazy) => bundle trang chủ không chứa antd Form, zod...
 * Mỗi trang lazy trả về { Component } theo chuẩn của React Router.
 */
export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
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
    ],
  },
]);
