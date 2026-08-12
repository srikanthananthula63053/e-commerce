import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../test/test-utils';
import { RegisterPage } from './RegisterPage';

describe('RegisterPage', () => {
  it('shows validation errors instead of submitting when the form is empty', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Must be a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
  });

  it('shows an email-format error for an invalid address', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register' });

    await userEvent.type(screen.getByLabelText('Name'), 'A Shopper');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'somepassword');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Must be a valid email address')).toBeInTheDocument();
  });
});
