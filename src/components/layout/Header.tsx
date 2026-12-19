import { useEffect, useState } from 'react';
import {
  BellOutlined,
  CloseOutlined,
  DashboardOutlined,
  HeartOutlined,
  LogoutOutlined,
  MenuOutlined,
  ProfileOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { Avatar, Badge, Button, Drawer, Dropdown, type MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../contexts/auth-context';
import { useCart } from '../../contexts/cart-context';
import { cn } from '../../lib/cn';
import { ROUTES, SECTIONS } from '../../routes';
import { Logo } from '../ui/Logo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NotificationBell } from './NotificationBell';
import { SearchBox } from './SearchBox';

export function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { totalQuantity } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  /** Màn hình nhỏ: ô tìm kiếm mở thành 1 hàng dưới header */
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: t('common.nav.categories'), to: `/#${SECTIONS.categories}` },
    { label: t('common.nav.products'), to: ROUTES.products },
    { label: t('common.nav.deals'), to: ROUTES.vouchers },
    { label: t('common.nav.faq'), to: `/#${SECTIONS.faq}` },
  ];

  const accountLinks = [
    { key: 'account', icon: <UserOutlined />, label: t('common.actions.account'), to: ROUTES.account },
    { key: 'orders', icon: <ProfileOutlined />, label: t('common.actions.orders'), to: ROUTES.orders },
    { key: 'wishlist', icon: <HeartOutlined />, label: t('wishlist.title'), to: ROUTES.wishlist },
    { key: 'notifications', icon: <BellOutlined />, label: t('notifications.title'), to: ROUTES.notifications },
    { key: 'vouchers', icon: <WalletOutlined />, label: t('vouchers.walletMenu'), to: `${ROUTES.vouchers}?tab=wallet` },
    ...(isAdmin ? [{ key: 'admin', icon: <DashboardOutlined />, label: t('common.nav.admin'), to: ROUTES.admin }] : []),
  ];

  const userMenu: MenuProps['items'] = [
    ...accountLinks.map(({ key, icon, label, to }) => ({ key, icon, label, onClick: () => navigate(to) })),
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: t('common.actions.logout'), danger: true, onClick: logout },
  ];

  const cartButton = (
    <Badge count={totalQuantity} size="small" offset={[-4, 4]}>
      <Button
        type="text"
        shape="circle"
        size="large"
        icon={<ShoppingCartOutlined className="text-xl" />}
        onClick={() => navigate(ROUTES.cart)}
        aria-label={`${t('common.cart')} (${totalQuantity})`}
      />
    </Badge>
  );

  return (
    <header
      className={cn(
        'sticky top-0 z-50 bg-white/90 backdrop-blur transition-shadow',
        scrolled && 'shadow-md shadow-slate-200/60',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.home} aria-label={t('common.nav.home')}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          {navItems.map((item) => (
            <Link key={item.to} to={item.to} className="font-medium text-slate-600 transition hover:text-brand-600">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <SearchBox className="hidden w-56 xl:block 2xl:w-72" />
          <Button
            type="text"
            shape="circle"
            size="large"
            className="xl:hidden"
            icon={searchOpen ? <CloseOutlined /> : <SearchOutlined className="text-lg" />}
            onClick={() => setSearchOpen((open) => !open)}
            aria-label={t('search.placeholder')}
            aria-expanded={searchOpen}
          />
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <NotificationBell />
          {cartButton}

          {user ? (
            <Dropdown menu={{ items: userMenu }} placement="bottomRight" trigger={['click']}>
              <button type="button" className="flex items-center gap-2 rounded-full p-1 transition hover:bg-slate-100">
                <Avatar src={user.avatarUrl} className="bg-brand-500">
                  {user.fullName.charAt(0).toUpperCase()}
                </Avatar>
                <span className="hidden max-w-32 truncate font-medium md:inline">{user.fullName}</span>
              </button>
            </Dropdown>
          ) : (
            <div className="hidden gap-2 md:flex">
              <Button onClick={() => navigate(ROUTES.login)}>{t('common.actions.login')}</Button>
              <Button type="primary" onClick={() => navigate(ROUTES.register)}>
                {t('common.actions.register')}
              </Button>
            </div>
          )}

          <Button
            type="text"
            shape="circle"
            size="large"
            className="lg:hidden"
            icon={<MenuOutlined />}
            onClick={() => setMenuOpen(true)}
            aria-label={t('common.openMenu')}
            aria-expanded={menuOpen}
          />
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-slate-100 px-4 py-3 sm:px-6 xl:hidden">
          <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} placement="right" size={300} title={<Logo />}>
        <nav className="flex flex-col" aria-label="Mobile">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="border-b border-slate-100 py-3 text-base font-medium text-slate-700"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 flex items-center justify-between">
          <span className="text-slate-500">{t('common.language')}</span>
          <LanguageSwitcher />
        </div>

        {user && (
          <nav className="mt-6 flex flex-col" aria-label={t('common.actions.account')}>
            {accountLinks.map((link) => (
              <Link
                key={link.key}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 border-b border-slate-100 py-3 text-base font-medium text-slate-700"
              >
                {link.icon} {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              className="flex items-center gap-3 py-3 text-left text-base font-medium text-red-500"
            >
              <LogoutOutlined /> {t('common.actions.logout')}
            </button>
          </nav>
        )}

        {!user && (
          <div className="mt-6 flex flex-col gap-3">
            <Button size="large" block onClick={() => navigate(ROUTES.login)}>
              {t('common.actions.login')}
            </Button>
            <Button type="primary" size="large" block onClick={() => navigate(ROUTES.register)}>
              {t('common.actions.register')}
            </Button>
          </div>
        )}
      </Drawer>
    </header>
  );
}
