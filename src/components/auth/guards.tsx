import type { ReactNode } from 'react';
import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { API_URL } from '../../lib/api';
import { ROUTES } from '../../routes';

/** Chưa đăng nhập => chuyển tới trang đăng nhập, đăng nhập xong quay lại đúng trang này */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname + location.search }} />;
  }
  return children ?? <Outlet />;
}

/** Các trang chỉ hoạt động khi có backend (đơn hàng, quản trị...) */
export function RequireApi({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  if (!API_URL) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <Result
          status="info"
          title={t('common.needBackend')}
          extra={<Link to={ROUTES.home}>{t('common.actions.backHome')}</Link>}
        />
      </div>
    );
  }
  return children ?? <Outlet />;
}

/** Khu quản trị: ADMIN hoặc nhân viên (STAFF). Quyền từng trang kiểm tra ở AdminLayout (AdminAccessGate). */
export function RequireAdmin({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const { isStaff } = useAuth();
  if (!isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Result
          status="403"
          title={t('admin.forbiddenTitle')}
          subTitle={t('admin.forbiddenDescription')}
          extra={
            <Link to={ROUTES.home}>
              <Button type="primary">{t('common.actions.backHome')}</Button>
            </Link>
          }
        />
      </div>
    );
  }
  return children ?? <Outlet />;
}
