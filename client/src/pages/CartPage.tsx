import { Link } from 'react-router-dom';
import { useCart, useRemoveCartItem, useUpdateCartItem } from '../features/cart/useCart';
import { useAppSelector } from '../store/hooks';

export function CartPage() {
  const { data: cart, isLoading } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const isAuthenticated = useAppSelector((state) => state.auth.status === 'authenticated');

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900">Your Cart</h1>
          <Link to="/products" className="text-sm text-blue-600 underline">
            Continue shopping
          </Link>
        </div>

        {isLoading && <p className="text-slate-500">Loading…</p>}

        {cart && cart.items.length === 0 && <p className="text-slate-500">Your cart is empty.</p>}

        {cart && cart.items.length > 0 && (
          <>
            <ul className="divide-y divide-slate-100">
              {cart.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  {item.product.images?.[0] && (
                    <img
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      className="h-14 w-14 rounded-md object-cover"
                    />
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900">{item.product.name}</p>
                    {item.variant && (
                      <p className="text-xs text-slate-500">
                        {item.variant.name}: {item.variant.value}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">${item.unitPrice.toFixed(2)} each</p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem.mutate({ itemId: item.id, quantity: Number(e.target.value) })
                    }
                    className="w-16 rounded-md border border-slate-300 px-2 py-1 text-sm"
                  />
                  <p className="w-16 text-right text-sm text-slate-900">
                    ${item.lineTotal.toFixed(2)}
                  </p>
                  <button
                    onClick={() => removeItem.mutate(item.id)}
                    aria-label="Remove item"
                    className="text-slate-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="text-sm text-slate-500">Subtotal</span>
              <span className="text-lg font-semibold text-slate-900">
                ${cart.subtotal.toFixed(2)}
              </span>
            </div>
            <Link
              to={isAuthenticated ? '/checkout' : '/login'}
              className="mt-4 block w-full rounded-md bg-slate-900 px-4 py-2 text-center text-white hover:bg-slate-700"
            >
              {isAuthenticated ? 'Checkout' : 'Log in to check out'}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
