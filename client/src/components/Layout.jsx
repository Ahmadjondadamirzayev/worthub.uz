import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import Toasts from './Toasts';
import ConsentBanner from './ConsentBanner';

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return (
    <>
      <a className="skip-link" href="#main">Asosiy mazmunga o‘tish</a>
      <Header />
      <main id="main" key={pathname} className="page-enter" style={{ flex: 1 }}><Outlet /></main>
      <Footer />
      <ConsentBanner />
      <Toasts />
    </>
  );
}
