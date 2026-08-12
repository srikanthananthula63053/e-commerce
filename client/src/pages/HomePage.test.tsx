import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../test/test-utils';
import { HomePage } from './HomePage';
import type { AuthState } from '../store/slices/authSlice';

const authenticatedUser = {
  id: '1',
  email: 'a@b.com',
  name: 'A',
  role: 'CUSTOMER' as const,
  createdAt: new Date().toISOString(),
};

function assertsLandingContent() {
  // HomePage renders two <h1> elements, so a name-filtered getByRole('heading')
  // would throw on multiple matches — assert on exact text instead.
  expect(screen.getByText('WELCOME TO STORE')).toBeInTheDocument();
  expect(screen.getByText('SRIKANTH E-Commerce')).toBeInTheDocument();
  const createAccountLink = screen.getByRole('link', { name: 'Create an Account' });
  expect(createAccountLink).toHaveAttribute('href', '/register');
}

describe('HomePage', () => {
  // Regression lock: '/' must never redirect away and must never render blank,
  // regardless of auth status — both were real bugs found via manual testing.
  it.each<[string, AuthState]>([
    ['loading', { status: 'loading', user: null }],
    ['unauthenticated', { status: 'unauthenticated', user: null }],
    ['authenticated', { status: 'authenticated', user: authenticatedUser }],
  ])('renders the same landing content when auth status is %s', (_label, auth) => {
    renderWithProviders(<HomePage />, { preloadedState: { auth }, route: '/' });
    assertsLandingContent();
  });
});
