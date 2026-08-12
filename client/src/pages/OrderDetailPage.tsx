import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useOrder, useCancelOrder } from '../features/orders/useOrders';
import { PaymentForm } from '../features/payments/PaymentForm';

const CANCELLABLE = new Set(['PENDING', 'PAID', 'PROCESSING']);

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-200 text-slate-600',
  REFUNDED: 'bg-slate-200 text-slate-600',
};

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const { data: order, isLoading } = useOrder(id, { pollWhilePending: awaitingPayment });
  const cancelOrder = useCancelOrder();

  if (isLoading) return <p className="p-10 text-center text-slate-500">Loading…</p>;
  if (!order) return <p className="p-10 text-center text-slate-500">Order not found.</p>;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Order #{order.id.slice(0, 8)}</h1>
            <p className="text-xs text-slate-500">
              Placed {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[order.status]}`}
          >
            {order.status}
          </span>
        </div>

        <ul className="mb-4 divide-y divide-slate-100 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>
                {item.productName}
                {item.variantValue && ` (${item.variantValue})`} × {item.quantity}
              </span>
              <span>${(Number(item.unitPrice) * item.quantity).toFixed(2)}</span>
            </li>
          ))}
        </ul>

        <div className="mb-4 flex justify-between border-t border-slate-200 pt-3 font-semibold text-slate-900">
          <span>Total</span>
          <span>${Number(order.total).toFixed(2)}</span>
        </div>

        {order.shippingLine1 && (
          <div className="mb-4 text-sm text-slate-600">
            <p className="font-medium text-slate-900">Shipping to</p>
            <p>
              {order.shippingLine1}, {order.shippingCity}, {order.shippingState}{' '}
              {order.shippingPostalCode}, {order.shippingCountry}
            </p>
          </div>
        )}

        {order.status === 'PENDING' && (
          <div className="mb-4 rounded-md border border-slate-200 p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              {awaitingPayment ? 'Confirming payment…' : 'Pay for this order'}
            </h2>
            {awaitingPayment ? (
              <p className="text-sm text-slate-500">
                Payment submitted — waiting for confirmation. This updates automatically.
              </p>
            ) : (
              <PaymentForm orderId={order.id} onPaid={() => setAwaitingPayment(true)} />
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <Link to="/orders" className="text-sm text-blue-600 underline">
            Back to orders
          </Link>
          {CANCELLABLE.has(order.status) && (
            <button
              onClick={() => cancelOrder.mutate(order.id)}
              disabled={cancelOrder.isPending}
              className="rounded-md border border-red-300 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
            >
              {cancelOrder.isPending ? 'Cancelling…' : 'Cancel order'}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
