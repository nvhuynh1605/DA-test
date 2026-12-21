import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Seo } from '../components/seo/Seo';
import { scrollToId } from '../lib/scroll';
import { ROUTES } from '../routes';

/** Trang riêng của từng người: không cho máy tìm kiếm lập chỉ mục (khớp Disallow trong robots.txt) */
const PRIVATE_PAGES = [
  { path: ROUTES.cart, title: 'cart.title' },
  { path: ROUTES.checkout, title: 'checkout.title' },
  { path: ROUTES.orders, title: 'orders.title' },
  { path: ROUTES.account, title: 'account.title' },
  { path: ROUTES.wishlist, title: 'wishlist.title' },
  { path: ROUTES.notifications, title: 'notifications.title' },
] as const;

function PrivatePageSeo() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const page = PRIVATE_PAGES.find((p) => pathname === p.path || pathname.startsWith(`${p.path}/`));
  return page ? <Seo title={t(page.title)} noindex /> : null;
}

/**
 * Cuộn tới #anchor khi URL có hash (vd: /#featured, /products/x#qa, /orders/x#returns), ngược lại cuộn lên đầu trang.
 * Mục đích thường chỉ có sau khi trang tải dữ liệu => đợi nó xuất hiện và giữ vị trí tới khi bố cục ổn định.
 */
function ScrollToHash() {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (hash) return scrollToId(decodeURIComponent(hash.slice(1)));
    window.scrollTo({ top: 0 });
  }, [hash, key]);

  return null;
}

export function MainLayout() {
  return (
    <>
      <ScrollToHash />
      <PrivatePageSeo />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
