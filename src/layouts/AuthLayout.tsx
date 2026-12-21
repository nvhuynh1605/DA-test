import { CheckCircleFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { TwoFactorStep } from '../components/auth/TwoFactorStep';
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher';
import { Seo } from '../components/seo/Seo';
import { Logo } from '../components/ui/Logo';
import { useAuth } from '../contexts/auth-context';
import { ROUTES } from '../routes';

/**
 * Layout cho trang đăng nhập / đăng ký / quên mật khẩu.
 * Người dùng đã đăng nhập sẽ được chuyển về trang trước đó (hoặc trang chủ).
 */
export function AuthLayout() {
  const { t } = useTranslation();
  const { isAuthenticated, twoFactorChallenge } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  // Trang đặt lại mật khẩu (mở từ email) vẫn dùng được khi đang đăng nhập
  if (isAuthenticated && location.pathname !== ROUTES.resetPassword) return <Navigate to={from} replace />;

  const perks = t('auth.aside.perks', { returnObjects: true }) as string[];
  const titleKey = {
    [ROUTES.login]: 'auth.login.title',
    [ROUTES.register]: 'auth.register.title',
    [ROUTES.forgotPassword]: 'auth.forgot.title',
    [ROUTES.resetPassword]: 'auth.reset.title',
  }[location.pathname] as 'auth.login.title' | undefined;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <Seo title={titleKey ? t(titleKey) : undefined} noindex />
      {/* Cột trái: thương hiệu (ẩn trên mobile) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
          <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-300/30 blur-3xl" />
        </div>

        <Logo inverted className="relative" />

        <div className="relative max-w-md">
          <h1 className="mb-4 text-4xl font-bold">{t('auth.aside.title')}</h1>
          <p className="mb-8 text-lg text-brand-50">{t('auth.aside.description')}</p>
          <ul className="space-y-3">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3">
                <CheckCircleFilled className="text-white" />
                {perk}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-brand-100">
          © {new Date().getFullYear()} {t('common.brand')}
        </p>
      </aside>

      {/* Cột phải: form */}
      <div className="flex flex-col bg-slate-50 lg:bg-white">
        <div className="flex items-center justify-between p-4 sm:p-6">
          <Link to="/" className="lg:invisible">
            <Logo />
          </Link>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8 lg:shadow-none">
            {/* Mật khẩu / Google đúng, tài khoản bật xác thực 2 lớp => nhập mã */}
            {twoFactorChallenge ? <TwoFactorStep /> : <Outlet />}
          </div>
        </div>
      </div>
    </div>
  );
}
