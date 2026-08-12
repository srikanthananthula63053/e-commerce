import { Link, useSearchParams } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { useAddToCart } from '../features/cart/useCart';
import { useAddToWishlist } from '../features/wishlist/useWishlist';
import { useProductList } from '../features/products/useProducts';
import { useCategories } from '../features/categories/useCategories';
import { showToast } from '../store/slices/uiSlice';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { Button } from '../components/ui/Button';
import type { ProductListQuery } from '../features/products/productsApi';
import { usePageTitle } from '../hooks/usePageTitle';

const SORT_OPTIONS: { value: NonNullable<ProductListQuery['sort']>; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A-Z' },
];

export function ProductsPage() {
  usePageTitle('Products');
  const [params, setParams] = useSearchParams();
  const isAuthenticated = useAppSelector((state) => state.auth.status === 'authenticated');
  const dispatch = useAppDispatch();
  const addToCart = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const { data: categories } = useCategories();

  const page = Number(params.get('page') ?? 1);
  const category = params.get('category') ?? undefined;
  const sort = (params.get('sort') as ProductListQuery['sort']) ?? 'newest';
  const q = params.get('q') ?? undefined;

  const { data, isLoading, isFetching, isError } = useProductList({ page, category, sort, q });

  function updateParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-6 text-xl font-semibold text-slate-900">Products</h1>

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <input
            type="search"
            defaultValue={q}
            placeholder="Search products…"
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParam('q', (e.target as HTMLInputElement).value);
            }}
            className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={category ?? ''}
            onChange={(e) => updateParam('category', e.target.value || undefined)}
            className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
          >
            <option value="">All categories</option>
            {categories?.map((cat) => (
              <optgroup key={cat.id} label={cat.name}>
                <option value={cat.slug}>{cat.name}</option>
                {cat.children?.map((child) => (
                  <option key={child.id} value={child.slug}>
                    {child.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {isError && <p className="text-red-600">Failed to load products.</p>}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {isLoading &&
            Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="p-3">
                <Skeleton className="mb-2 aspect-square w-full" />
                <Skeleton className="mb-1 h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </Card>
            ))}

          {data?.products.map((product) => (
            <Card key={product.id} className="flex flex-col p-3">
              <Link to={`/products/${product.slug}`}>
                {product.images[0] && (
                  <img
                    src={product.images[0].url}
                    alt={product.name}
                    className="mb-2 aspect-square w-full rounded-md object-cover"
                  />
                )}
                <h2 className="text-sm font-medium text-slate-900">{product.name}</h2>
                <p className="mb-2 text-sm text-slate-500">${product.price}</p>
              </Link>
              <div className="mt-auto flex gap-2">
                <button
                  onClick={() =>
                    addToCart.mutate(
                      { productId: product.id, quantity: 1 },
                      {
                        onSuccess: () => dispatch(showToast(`Added ${product.name}`, 'success')),
                        onError: () => dispatch(showToast('Could not add to cart', 'error')),
                      },
                    )
                  }
                  disabled={product.stock <= 0}
                  className="flex-1 rounded-md bg-slate-900 px-2 py-1.5 text-xs text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {product.stock > 0 ? 'Add to cart' : 'Out of stock'}
                </button>
                {isAuthenticated && (
                  <button
                    onClick={() => addToWishlist.mutate(product.id)}
                    aria-label="Add to wishlist"
                    className="rounded-md border border-slate-300 px-2 py-1.5 text-xs hover:bg-slate-100"
                  >
                    ♥
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>

        {data && data.products.length === 0 && !isLoading && (
          <p className="mt-6 text-center text-slate-500">No products match your filters.</p>
        )}

        {data && data.meta.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button
              variant="secondary"
              disabled={page <= 1 || isFetching}
              onClick={() => updateParam('page', String(page - 1))}
            >
              Previous
            </Button>
            <span className="text-sm text-slate-600">
              Page {data.meta.page} of {data.meta.totalPages}
            </span>
            <Button
              variant="secondary"
              disabled={page >= data.meta.totalPages || isFetching}
              onClick={() => updateParam('page', String(page + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
