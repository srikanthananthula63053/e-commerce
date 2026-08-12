import { Link } from 'react-router-dom';
import { useOrders } from '../features/orders/useOrders';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-200 text-slate-600',
  REFUNDED: 'bg-slate-200 text-slate-600',
};

export function OrdersPage() {
  const { data: orders, isLoading } = useOrders();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900">Your Orders</h1>
          <Link to="/products" className="text-sm text-blue-600 underline">
            Continue shopping
          </Link>
        </div>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {orders && orders.length === 0 && (
          <p className="text-slate-500">You haven&apos;t placed any orders yet.</p>
        )}

        {orders && orders.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/orders/${order.id}`}
                  className="flex items-center justify-between py-3 text-sm hover:bg-slate-50"
                >
                  <div>
                    <p className="font-medium text-slate-900">Order #{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString()} · $
                      {Number(order.total).toFixed(2)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[order.status]}`}
                  >
                    {order.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
