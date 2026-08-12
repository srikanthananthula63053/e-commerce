import { Link } from 'react-router-dom';
import { useWishlist, useRemoveFromWishlist } from '../features/wishlist/useWishlist';
import { useAddToCart } from '../features/cart/useCart';

export function WishlistPage() {
  const { data: wishlist, isLoading } = useWishlist(true);
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();

  function moveToCart(productId: string) {
    addToCart.mutate({ productId, quantity: 1 });
    removeFromWishlist.mutate(productId);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900">Your Wishlist</h1>
          <Link to="/products" className="text-sm text-blue-600 underline">
            Continue shopping
          </Link>
        </div>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {wishlist && wishlist.length === 0 && (
          <p className="text-slate-500">Your wishlist is empty.</p>
        )}

        {wishlist && wishlist.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {wishlist.map((item) => (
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
                  <p className="text-xs text-slate-500">${item.product.price}</p>
                </div>
                <button
                  onClick={() => moveToCart(item.productId)}
                  className="rounded-md bg-slate-900 px-2 py-1.5 text-xs text-white hover:bg-slate-700"
                >
                  Move to cart
                </button>
                <button
                  onClick={() => removeFromWishlist.mutate(item.productId)}
                  aria-label="Remove from wishlist"
                  className="text-slate-400 hover:text-red-600"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
