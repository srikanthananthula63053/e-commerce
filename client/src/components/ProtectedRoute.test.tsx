import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { renderWithProviders } from '../../test/test-utils';
import { ProtectedRoute } from './ProtectedRoute';
import type { AuthState } from '../store/slices/authSlice';

function renderProtected(auth: AuthState, roles?: ('CUSTOMER' | 'ADMIN')[]) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<div>Login page</div>} />
      <Route
        path="/"
        element={
          <ProtectedRoute roles={roles}>
            <div>Secret content</div>
          </ProtectedRoute>
        }
      />
    </Routes>,
    { preloadedState: { auth }, route: '/' },
  );
}

const customerUser = {
  id: '1',
  email: 'a@b.com',
  name: 'A',
  role: 'CUSTOMER' as const,
  createdAt: new Date().toISOString(),
};

describe('ProtectedRoute', () => {
  it('shows a loading state while auth status is still resolving', () => {
    renderProtected({ user: null, status: 'loading' });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('redirects to /login when unauthenticated', () => {
    renderProtected({ user: null, status: 'unauthenticated' });
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('renders children when authenticated', () => {
    renderProtected({ status: 'authenticated', user: customerUser });
    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('shows Forbidden when authenticated but missing the required role', () => {
    renderProtected({ status: 'authenticated', user: customerUser }, ['ADMIN']);
    expect(screen.getByText('Forbidden')).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });
});
