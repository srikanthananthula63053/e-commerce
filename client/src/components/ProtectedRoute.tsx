import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import type { PublicUser } from '../features/auth/authApi';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: PublicUser['role'][];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { status, user } = useAppSelector((state) => state.auth);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>
    );
  }

  if (status === 'unauthenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 text-slate-700">
        <h1 className="text-xl font-semibold">Forbidden</h1>
        <p className="text-slate-500">You don&apos;t have permission to view this page.</p>
      </div>
    );
  }

  return <>{children}</>;
}
