import { useState } from 'react';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../store/hooks';
import { setCredentials } from '../store/slices/authSlice';
import * as authApi from '../features/auth/authApi';
import { useMergeCart } from '../features/cart/useCart';
import { loginSchema, type LoginFormValues } from '../features/auth/authSchemas';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mergeCart = useMergeCart();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      // Re-parsed rather than passed straight through: zodResolver already validated
      // these values, but its generic inference doesn't always narrow `values` to the
      // schema's required-fields shape at the call site — re-parsing is a cheap no-op
      // here and gives the compiler (and any future caller) an unambiguous type.
      const user = await authApi.login(loginSchema.parse(values));
      dispatch(setCredentials(user));
      // Reconcile any guest-cart items into the now-logged-in user's cart. Login already
      // succeeded at this point, so a merge failure shouldn't block navigation or show
      // a "Login failed" error — just proceed with whatever cart state exists.
      await mergeCart.mutateAsync().catch(() => undefined);
      navigate('/products');
    } catch (err) {
      setFormError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error?.message ?? 'Login failed')
          : 'Login failed',
      );
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h1 className="mb-4 text-xl font-semibold text-slate-900">Log in</h1>

        {formError && (
          <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
        )}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Log in
        </Button>

        <p className="mt-4 text-center text-sm text-slate-500">
          No account?{' '}
          <Link to="/register" className="text-blue-600 underline">
            Register
          </Link>
        </p>
      </form>
    </main>
  );
}
