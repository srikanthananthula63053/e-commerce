import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/test-utils';
import { Header } from './Header';
import type { AuthState } from '../store/slices/authSlice';

// MiniCart calls useCart() unconditionally on mount, which would otherwise fire a
// real network request. Mocked explicitly for determinism (see testing plan notes) —
// unlike the rest of the suite, this component always touches the network on mount.
vi.mock('../features/cart/cartApi', () => ({
  getCart: vi.fn().mockResolvedValue({ id: 'cart-1', items: [], subtotal: 0, itemCount: 0 }),
}));

const customerUser = {
  id: '1',
  email: 'customer@example.com',
  name: 'Jamie Customer',
  role: 'CUSTOMER' as const,
  createdAt: new Date().toISOString(),
};

const adminUser = { ...customerUser, id: '2', name: 'Alex Admin', role: 'ADMIN' as const };

function renderHeader(auth: AuthState) {
  return renderWithProviders(<Header />, { preloadedState: { auth } });
}

describe('Header', () => {
  it('shows the store brand name linking to /', () => {
    renderHeader({ status: 'unauthenticated', user: null });
    const brand = screen.getByRole('link', { name: 'Srikanth Store' });
    expect(brand).toHaveAttribute('href', '/');
  });

  it('labels the products nav link "Home"', () => {
    renderHeader({ status: 'unauthenticated', user: null });
    const homeLink = screen.getByRole('link', { name: 'Home' });
    expect(homeLink).toHaveAttribute('href', '/products');
    expect(screen.queryByRole('link', { name: 'Products' })).not.toBeInTheDocument();
  });

  it('shows a Log in link when unauthenticated, no account dropdown', () => {
    renderHeader({ status: 'unauthenticated', user: null });
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.queryByText(customerUser.name)).not.toBeInTheDocument();
  });

  it('shows the account dropdown with Log out but no Account link, for a customer', async () => {
    renderHeader({ status: 'authenticated', user: customerUser });

    await userEvent.click(screen.getByRole('button', { name: `${customerUser.name} ▾` }));

    expect(await screen.findByText('Log out')).toBeInTheDocument();
    expect(screen.queryByText('Account')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
  });

  it('shows an Admin link in the dropdown for an admin user', async () => {
    renderHeader({ status: 'authenticated', user: adminUser });

    await userEvent.click(screen.getByRole('button', { name: `${adminUser.name} ▾` }));

    expect(await screen.findByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Log out')).toBeInTheDocument();
  });
});
