import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { scrollToId } from '../lib/scroll';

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
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
