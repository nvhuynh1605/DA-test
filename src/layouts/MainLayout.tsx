import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';

/** Cuộn tới #anchor khi URL có hash (vd: /#featured), ngược lại cuộn lên đầu trang */
function ScrollToHash() {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0 });
    }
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
