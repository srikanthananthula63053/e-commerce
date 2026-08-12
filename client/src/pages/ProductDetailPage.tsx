import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { useProductDetail } from '../features/products/useProducts';
import { useReviews, useCreateReview } from '../features/reviews/useReviews';
import { useAddToCart } from '../features/cart/useCart';
import { useAddToWishlist } from '../features/wishlist/useWishlist';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { showToast } from '../store/slices/uiSlice';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { usePageTitle } from '../hooks/usePageTitle';
import type { ProductVariantDTO } from '../features/products/productsApi';

function groupVariants(variants: ProductVariantDTO[]): Map<string, ProductVariantDTO[]> {
  const groups = new Map<string, ProductVariantDTO[]>();
  for (const v of variants) {
    const group = groups.get(v.name) ?? [];
    group.push(v);
    groups.set(v.name, group);
  }
  return groups;
}

function ReviewForm({ productId }: { productId: string }) {
  const createReview = useCreateReview(productId);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  async function handleSubmit() {
    setError(null);
    try {
      await createReview.mutateAsync({ rating, comment: comment || undefined });
      setComment('');
      dispatch(showToast('Review posted', 'success'));
    } catch (err) {
      setError(
        axios.isAxiosError(err) ? (err.response?.data?.error?.message ?? 'Failed') : 'Failed',
      );
    }
  }

  return (
    <div className="mt-4 rounded-md border border-slate-200 p-4">
      <h3 className="mb-2 text-sm font-semibold text-slate-900">Leave a review</h3>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <div className="mb-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} stars`}
            className={n <= rating ? 'text-amber-500' : 'text-slate-300'}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment"
        className="mb-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        rows={2}
      />
      <Button onClick={handleSubmit} isLoading={createReview.isPending}>
        Submit review
      </Button>
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProductDetail(slug);
  usePageTitle(product?.name);
  const { data: reviews } = useReviews(product?.id);
  const addToCart = useAddToCart();
  // A separate mutation instance (not a shared one with addToCart) so "Order" and
  // "Add to cart" each show their own loading state instead of both spinning together.
  const buyNow = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const isAuthenticated = useAppSelector((state) => state.auth.status === 'authenticated');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const variantGroups = useMemo(
    () => (product ? groupVariants(product.variants) : new Map<string, ProductVariantDTO[]>()),
    [product],
  );

  const selectedVariant = useMemo(() => {
    if (!product || product.variants.length === 0) return null;
    for (const [name, value] of Object.entries(selectedVariants)) {
      const match = product.variants.find((v) => v.name === name && v.value === value);
      if (match) return match;
    }
    return null;
  }, [product, selectedVariants]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <Skeleton className="aspect-square w-full" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return <p className="p-10 text-center text-slate-500">Product not found.</p>;
  }

  const effectivePrice = Number(product.price) + Number(selectedVariant?.priceDelta ?? 0);
  const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
  const needsVariantSelection = variantGroups.size > 0 && !selectedVariant;

  function handleAddToCart() {
    addToCart.mutate(
      { productId: product!.id, variantId: selectedVariant?.id, quantity: 1 },
      {
        onSuccess: () => dispatch(showToast(`Added ${product!.name} to cart`, 'success')),
        onError: () => dispatch(showToast('Could not add to cart', 'error')),
      },
    );
  }

  // "Order" reuses the existing cart-based checkout flow rather than a separate
  // single-item order path: add this item to the cart, then go straight to checkout.
  // Checkout is a protected route, so an unauthenticated shopper lands on /login first —
  // the same place they'd end up manually adding to cart and clicking checkout.
  function handleOrderNow() {
    buyNow.mutate(
      { productId: product!.id, variantId: selectedVariant?.id, quantity: 1 },
      {
        onSuccess: () => navigate('/checkout'),
        onError: () => dispatch(showToast('Could not start your order', 'error')),
      },
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <nav className="mb-6 text-sm text-slate-500">
        <Link to="/products" className="hover:underline">
          Products
        </Link>
        {' / '}
        <Link to={`/products?category=${product.category.slug}`} className="hover:underline">
          {product.category.name}
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div>
          <div className="mb-3 aspect-square overflow-hidden rounded-lg bg-slate-100">
            {product.images[activeImage] && (
              <img
                src={product.images[activeImage].url}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-16 overflow-hidden rounded-md border-2 ${
                    i === activeImage ? 'border-slate-900' : 'border-transparent'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{product.name}</h1>
          {product.rating.count > 0 && (
            <p className="mt-1 text-sm text-slate-500">
              ★ {product.rating.average?.toFixed(1)} ({product.rating.count} review
              {product.rating.count === 1 ? '' : 's'})
            </p>
          )}
          <p className="mt-3 text-2xl font-semibold text-slate-900">${effectivePrice.toFixed(2)}</p>
          <p className="mt-3 text-sm text-slate-600">{product.description}</p>

          {[...variantGroups.entries()].map(([name, options]) => (
            <div key={name} className="mt-4">
              <p className="mb-1 text-sm font-medium text-slate-700">{name}</p>
              <div className="flex flex-wrap gap-2">
                {options.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSelectedVariants((s) => ({ ...s, [name]: opt.value }))}
                    className={`rounded-md border px-3 py-1.5 text-sm ${
                      selectedVariants[name] === opt.value
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.value}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-6 flex gap-2">
            <Button
              onClick={handleAddToCart}
              disabled={availableStock <= 0 || needsVariantSelection || addToCart.isPending}
              isLoading={addToCart.isPending}
            >
              {availableStock <= 0
                ? 'Out of stock'
                : needsVariantSelection
                  ? 'Select an option'
                  : 'Add to cart'}
            </Button>
            <Button
              variant="secondary"
              onClick={handleOrderNow}
              disabled={availableStock <= 0 || needsVariantSelection || buyNow.isPending}
              isLoading={buyNow.isPending}
            >
              {availableStock <= 0
                ? 'Out of stock'
                : needsVariantSelection
                  ? 'Select an option'
                  : 'Order'}
            </Button>
            {isAuthenticated && (
              <Button
                variant="secondary"
                onClick={() =>
                  addToWishlist.mutate(product.id, {
                    onSuccess: () => dispatch(showToast('Added to wishlist', 'success')),
                  })
                }
              >
                ♥ Wishlist
              </Button>
            )}
          </div>
        </div>
      </div>

      {product.related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Related products</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {product.related.map((r) => (
              <Link key={r.id} to={`/products/${r.slug}`}>
                <Card className="p-3">
                  {r.images[0] && (
                    <img
                      src={r.images[0].url}
                      alt={r.name}
                      className="mb-2 aspect-square w-full rounded-md object-cover"
                    />
                  )}
                  <p className="truncate text-sm text-slate-900">{r.name}</p>
                  <p className="text-sm text-slate-500">${r.price}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Reviews</h2>
        {reviews && reviews.length === 0 && (
          <p className="text-sm text-slate-500">No reviews yet.</p>
        )}
        <ul className="space-y-3">
          {reviews?.map((review) => (
            <li key={review.id} className="rounded-md border border-slate-200 p-3">
              <div className="mb-1 flex items-center gap-2 text-sm">
                <span className="text-amber-500">{'★'.repeat(review.rating)}</span>
                <span className="font-medium text-slate-900">{review.user.name}</span>
              </div>
              {review.comment && <p className="text-sm text-slate-600">{review.comment}</p>}
            </li>
          ))}
        </ul>
        {isAuthenticated ? (
          <ReviewForm productId={product.id} />
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            <Link to="/login" className="text-blue-600 underline">
              Log in
            </Link>{' '}
            to leave a review.
          </p>
        )}
      </section>
    </main>
  );
}
