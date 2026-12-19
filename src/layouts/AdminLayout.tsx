import { useState } from 'react';
import {
  AppstoreOutlined,
  BankOutlined,
  BarChartOutlined,
  DashboardOutlined,
  GiftOutlined,
  InboxOutlined,
  MenuOutlined,
  RollbackOutlined,
  ShopOutlined,
  ShoppingOutlined,
  TagsOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Avatar, Badge, Button, Drawer, Menu, type MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher';
import { Logo } from '../components/ui/Logo';
import { useAuth } from '../contexts/auth-context';
import { ROUTES } from '../routes';
import { adminService } from '../services/admin';
import { inventoryService } from '../services/inventory';
import { questionService } from '../services/questions';

/** Khung trang quản trị: menu trái (desktop) / ngăn kéo (mobile) + nội dung */
export function AdminLayout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  // Số yêu cầu đổi trả chờ duyệt (cập nhật mỗi phút và sau mỗi thao tác quản trị)
  const { data: pendingReturns = 0 } = useQuery({
    queryKey: ['admin', 'returns', 'pending-count'],
    queryFn: adminService.pendingReturns,
    refetchInterval: 60_000,
  });
  const { data: pendingQuestions = 0 } = useQuery({
    queryKey: ['admin', 'questions', 'pending-count'],
    queryFn: questionService.pendingCount,
    refetchInterval: 60_000,
  });

  const { data: lowStock = 0 } = useQuery({
    queryKey: ['admin', 'inventory', 'low-stock-count'],
    queryFn: inventoryService.lowStockCount,
    refetchInterval: 60_000,
  });

  const items: MenuProps['items'] = [
    { key: ROUTES.admin, icon: <DashboardOutlined />, label: t('admin.menu.dashboard') },
    { key: ROUTES.adminReports, icon: <BarChartOutlined />, label: t('admin.menu.reports') },
    { key: ROUTES.adminOrders, icon: <ShoppingOutlined />, label: t('admin.menu.orders') },
    { key: ROUTES.adminProducts, icon: <AppstoreOutlined />, label: t('admin.menu.products') },
    {
      key: ROUTES.adminInventory,
      icon: <InboxOutlined />,
      label: (
        <span className="flex items-center justify-between gap-2">
          {t('admin.menu.inventory')}
          <Badge
            count={lowStock}
            size="small"
            color="orange"
            title={t('admin.inventory.lowBadge', { count: lowStock })}
          />
        </span>
      ),
    },
    { key: ROUTES.adminCategories, icon: <TagsOutlined />, label: t('admin.menu.categories') },
    { key: ROUTES.adminCoupons, icon: <GiftOutlined />, label: t('admin.menu.coupons') },
    { key: ROUTES.adminFlashSales, icon: <ThunderboltOutlined />, label: t('admin.menu.flashSales') },
    {
      key: ROUTES.adminReturns,
      icon: <RollbackOutlined />,
      label: (
        <span className="flex items-center justify-between gap-2">
          {t('admin.menu.returns')}
          <Badge count={pendingReturns} size="small" />
        </span>
      ),
    },
    {
      key: ROUTES.adminQuestions,
      icon: <QuestionCircleOutlined />,
      label: (
        <span className="flex items-center justify-between gap-2">
          {t('admin.menu.questions')}
          <Badge count={pendingQuestions} size="small" />
        </span>
      ),
    },
    { key: ROUTES.adminPayments, icon: <BankOutlined />, label: t('admin.menu.payments') },
    { key: ROUTES.adminUsers, icon: <TeamOutlined />, label: t('admin.menu.users') },
  ];
  // Mục đang chọn: khớp dài nhất (vd: /admin/orders khớp "Đơn hàng", không phải "Tổng quan")
  const selected =
    [
      ROUTES.adminReports,
      ROUTES.adminOrders,
      ROUTES.adminProducts,
      ROUTES.adminInventory,
      ROUTES.adminCategories,
      ROUTES.adminCoupons,
      ROUTES.adminPayments,
      ROUTES.adminReturns,
      ROUTES.adminFlashSales,
      ROUTES.adminQuestions,
      ROUTES.adminUsers,
    ].find((key) => pathname.startsWith(key)) ?? ROUTES.admin;

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={[selected]}
      items={items}
      onClick={({ key }) => {
        navigate(key);
        setMenuOpen(false);
      }}
      className="border-none"
    />
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-100 bg-white lg:flex">
        <Link to={ROUTES.admin} className="flex h-16 items-center gap-2 px-6">
          <Logo />
          <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
            {t('admin.title')}
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto px-2">{menu}</div>
        <Link
          to={ROUTES.home}
          className="flex items-center gap-2 border-t border-slate-100 px-6 py-4 text-slate-600 hover:text-brand-600"
        >
          <ShopOutlined /> {t('admin.backToShop')}
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={() => setMenuOpen(true)}
              aria-label={t('common.openMenu')}
            />
            <Logo />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Avatar className="bg-brand-500">{user?.fullName.charAt(0).toUpperCase()}</Avatar>
            <span className="hidden max-w-40 truncate font-medium sm:inline">{user?.fullName}</span>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} placement="left" size={260} title={t('admin.title')}>
        {menu}
        <Link to={ROUTES.home} className="mt-4 flex items-center gap-2 px-6 text-slate-600">
          <ShopOutlined /> {t('admin.backToShop')}
        </Link>
      </Drawer>
    </div>
  );
}
