import { useState } from 'react';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../store/hooks';
import { setCredentials } from '../store/slices/authSlice';
import * as authApi from '../features/auth/authApi';
import { useMergeCart } from '../features/cart/useCart';
import { registerSchema, type RegisterFormValues } from '../features/auth/authSchemas';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mergeCart = useMergeCart();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      // See LoginPage.tsx for why this re-parses rather than passing `values` straight through.
      const user = await authApi.register(registerSchema.parse(values));
      dispatch(setCredentials(user));
      // Reconcile any guest-cart items into the newly created account's cart.
      await mergeCart.mutateAsync().catch(() => undefined);
      navigate('/products');
    } catch (err) {
      setFormError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error?.message ?? 'Registration failed')
          : 'Registration failed',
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
        <h1 className="mb-4 text-xl font-semibold text-slate-900">Create an account</h1>

        {formError && (
          <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
        )}

        <Input
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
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
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Create account
        </Button>

        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 underline">
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}
