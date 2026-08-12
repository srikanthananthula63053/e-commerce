import { useState } from 'react';
import { useAdminCustomers, useSetCustomerActive } from '../../features/admin/useAdminCustomers';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/slices/uiSlice';
import { usePageTitle } from '../../hooks/usePageTitle';
import axios from 'axios';

export function AdminCustomersPage() {
  usePageTitle('Admin: Customers');
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((state) => state.auth.user?.id);
  const [search, setSearch] = useState('');
  const { data: users, isLoading } = useAdminCustomers(search || undefined);
  const setActive = useSetCustomerActive();

  function toggleActive(id: string, isActive: boolean) {
    setActive.mutate(
      { id, isActive: !isActive },
      {
        onSuccess: () =>
          dispatch(showToast(!isActive ? 'Account enabled' : 'Account disabled', 'success')),
        onError: (err) => {
          const message = axios.isAxiosError(err)
            ? (err.response?.data?.error?.message ?? 'Could not update account')
            : 'Could not update account';
          dispatch(showToast(message, 'error'));
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Customers</h1>

      <input
        type="search"
        placeholder="Search by name or email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-2 text-sm"
      />

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users?.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2 text-slate-900">{u.name}</td>
                  <td className="px-4 py-2 text-slate-700">{u.email}</td>
                  <td className="px-4 py-2 text-slate-700">{u.role}</td>
                  <td className="px-4 py-2">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        u.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right">
                    {u.id !== currentUserId && (
                      <button
                        onClick={() => toggleActive(u.id, u.isActive)}
                        className={
                          u.isActive
                            ? 'text-red-600 hover:underline'
                            : 'text-blue-600 hover:underline'
                        }
                      >
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
