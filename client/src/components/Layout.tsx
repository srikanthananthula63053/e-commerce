import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { ToastViewport } from './ui/ToastViewport';

const NO_HEADER_ROUTES = ['/', '/register', '/login'];

export function Layout() {
  // The landing, sign-up, and login pages are all nav-free gates — no header until
  // an account exists. Every other route keeps the normal header.
  const hideHeader = NO_HEADER_ROUTES.includes(useLocation().pathname);

  return (
    <>
      {!hideHeader && <Header />}
      <Outlet />
      <ToastViewport />
    </>
  );
}
