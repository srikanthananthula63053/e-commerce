import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { toggleMobileMenu, closeMobileMenu } from '../store/slices/uiSlice';
import { clearCredentials } from '../store/slices/authSlice';
import { useCart } from '../features/cart/useCart';
import * as authApi from '../features/auth/authApi';

function CartBadge() {
  const { data: cart } = useCart();
  if (!cart || cart.itemCount === 0) return null;
  return (
    <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-medium text-white">
      {cart.itemCount}
    </span>
  );
}

function MiniCart() {
  const { data: cart } = useCart();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="flex items-center text-sm text-slate-700 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
          Cart
          <CartBadge />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
        >
          {!cart || cart.items.length === 0 ? (
            <p className="p-2 text-sm text-slate-500">Your cart is empty.</p>
          ) : (
            <>
              <ul className="mb-2 max-h-64 space-y-2 overflow-y-auto">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex justify-between text-sm">
                    <span className="truncate pr-2 text-slate-700">
                      {item.product.name} × {item.quantity}
                    </span>
                    <span className="shrink-0 text-slate-900">${item.lineTotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="mb-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-semibold text-slate-900">
                <span>Subtotal</span>
                <span>${cart.subtotal.toFixed(2)}</span>
              </div>
            </>
          )}
          <Link
            to="/cart"
            className="block rounded-md bg-slate-900 px-3 py-2 text-center text-sm text-white hover:bg-slate-700"
          >
            View cart
          </Link>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const NAV_LINKS = [
  { to: '/products', label: 'Home' },
  { to: '/orders', label: 'Orders', authOnly: true },
  { to: '/wishlist', label: 'Wishlist', authOnly: true },
];

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, status } = useAppSelector((state) => state.auth);
  const isMobileMenuOpen = useAppSelector((state) => state.ui.isMobileMenuOpen);
  const isAuthenticated = status === 'authenticated';

  async function handleLogout() {
    await authApi.logout();
    dispatch(clearCredentials());
    dispatch(closeMobileMenu());
    navigate('/login');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-semibold text-slate-900">
          Srikanth Store
        </Link>

        <nav className="hidden items-center gap-5 md:flex">
          {NAV_LINKS.filter((link) => !link.authOnly || isAuthenticated).map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
          <MiniCart />
          {isAuthenticated && user ? (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="text-sm text-slate-600 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900">
                  {user.name} ▾
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                >
                  {user.role === 'ADMIN' && (
                    <DropdownMenu.Item asChild>
                      <Link
                        to="/admin"
                        className="block cursor-pointer rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        Admin
                      </Link>
                    </DropdownMenu.Item>
                  )}
                  <DropdownMenu.Item
                    onSelect={handleLogout}
                    className="cursor-pointer rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    Log out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700"
            >
              Log in
            </Link>
          )}
        </nav>

        <button
          onClick={() => dispatch(toggleMobileMenu())}
          aria-label="Toggle menu"
          aria-expanded={isMobileMenuOpen}
          className="text-slate-700 md:hidden"
        >
          {isMobileMenuOpen ? '✕' : '☰'}
        </button>
      </div>

      {isMobileMenuOpen && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-3 md:hidden">
          {NAV_LINKS.filter((link) => !link.authOnly || isAuthenticated).map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => dispatch(closeMobileMenu())}
              className="rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/cart"
            onClick={() => dispatch(closeMobileMenu())}
            className="rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            Cart
          </Link>
          {isAuthenticated && user ? (
            <>
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  onClick={() => dispatch(closeMobileMenu())}
                  className="rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-100"
                >
                  Admin
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="rounded-md px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => dispatch(closeMobileMenu())}
              className="rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              Log in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
