import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  useAdminOrders,
  useUpdateOrderStatusAdmin,
  useRefundOrder,
} from '../../features/admin/useAdminOrders';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/slices/uiSlice';
import { Button } from '../../components/ui/Button';
import { usePageTitle } from '../../hooks/usePageTitle';
import type { OrderStatus } from '../../features/orders/ordersApi';

const STATUSES: OrderStatus[] = [
  'PENDING',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-200 text-slate-600',
  REFUNDED: 'bg-slate-200 text-slate-600',
};

export function AdminOrdersPage() {
  usePageTitle('Admin: Orders');
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [search, setSearch] = useState('');
  const { data, isLoading } = useAdminOrders({
    status: status || undefined,
    search: search || undefined,
  });
  const updateStatus = useUpdateOrderStatusAdmin();
  const refund = useRefundOrder();

  function handleStatusChange(orderId: string, next: OrderStatus) {
    updateStatus.mutate(
      { id: orderId, status: next },
      {
        onSuccess: () => dispatch(showToast('Order status updated', 'success')),
        onError: (err) => {
          const message = axios.isAxiosError(err)
            ? (err.response?.data?.error?.message ?? 'Could not update status')
            : 'Could not update status';
          dispatch(showToast(message, 'error'));
        },
      },
    );
  }

  function handleRefund(orderId: string) {
    if (!confirm('Refund this order in full?')) return;
    refund.mutate(
      { id: orderId },
      {
        onSuccess: () => dispatch(showToast('Order refunded', 'success')),
        onError: (err) => {
          const message = axios.isAxiosError(err)
            ? (err.response?.data?.error?.message ?? 'Refund failed')
            : 'Refund failed';
          dispatch(showToast(message, 'error'));
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Orders</h1>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search by order id or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | '')}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Order</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-2">
                    <Link to={`/orders/${order.id}`} className="text-blue-600 hover:underline">
                      #{order.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="px-4 py-2">
                    <p className="text-slate-900">{order.user.name}</p>
                    <p className="text-xs text-slate-500">{order.user.email}</p>
                  </td>
                  <td className="px-4 py-2">${Number(order.total).toFixed(2)}</td>
                  <td className="px-4 py-2">
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className={`rounded-full border-0 px-2 py-1 text-xs font-medium ${STATUS_STYLES[order.status]}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2 text-right">
                    {(order.status === 'PAID' ||
                      order.status === 'PROCESSING' ||
                      order.status === 'SHIPPED') && (
                      <Button
                        variant="danger"
                        onClick={() => handleRefund(order.id)}
                        className="text-xs"
                      >
                        Refund
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.orders.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">No orders match.</p>
          )}
        </div>
      )}
    </div>
  );
}
