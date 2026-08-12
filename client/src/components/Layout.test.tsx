import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { renderWithProviders } from '../../test/test-utils';
import { Layout } from './Layout';

// Layout renders <Header/>, which mounts MiniCart -> useCart() on mount. Mocked for
// the same reason as Header.test.tsx: avoid a real network call on every render here.
vi.mock('../features/cart/cartApi', () => ({
  getCart: vi.fn().mockResolvedValue({ id: 'cart-1', items: [], subtotal: 0, itemCount: 0 }),
}));

function renderLayoutAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<div>Home content</div>} />
        <Route path="/login" element={<div>Login content</div>} />
        <Route path="/register" element={<div>Register content</div>} />
        <Route path="/products" element={<div>Products content</div>} />
      </Route>
    </Routes>,
    { route },
  );
}

describe('Layout', () => {
  it.each(['/', '/login', '/register'])('hides the header on %s', (route) => {
    renderLayoutAt(route);
    expect(screen.queryByText('Srikanth Store')).not.toBeInTheDocument();
  });

  it('shows the header on other routes, e.g. /products', () => {
    renderLayoutAt('/products');
    expect(screen.getByText('Srikanth Store')).toBeInTheDocument();
  });

  it('always renders the routed page content regardless of header visibility', () => {
    renderLayoutAt('/');
    expect(screen.getByText('Home content')).toBeInTheDocument();
  });
});
