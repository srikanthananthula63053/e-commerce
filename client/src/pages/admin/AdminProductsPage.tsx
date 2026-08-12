import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useProductList } from '../../features/products/useProducts';
import { getProductBySlug } from '../../features/products/productsApi';
import { useCategories } from '../../features/categories/useCategories';
import {
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from '../../features/admin/useAdminProducts';
import { uploadProductImage } from '../../features/admin/adminProductsApi';
import { productFormSchema, type ProductFormValues } from '../../features/admin/productFormSchema';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/slices/uiSlice';
import { usePageTitle } from '../../hooks/usePageTitle';
import type { CategoryDTO } from '../../features/categories/categoriesApi';

function flattenCategories(categories: CategoryDTO[] | undefined): CategoryDTO[] {
  if (!categories) return [];
  return categories.flatMap((c) => [c, ...(c.children ?? [])]);
}

function ProductForm({
  defaultValues,
  onSubmit,
  submitLabel,
}: {
  defaultValues?: Partial<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  submitLabel: string;
}) {
  const { data: categories } = useCategories();
  const flatCategories = flattenCategories(categories);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const url = await uploadProductImage(file);
      setValue('imageUrl', url);
    } catch (err) {
      setFormError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error?.message ?? 'Upload failed')
          : 'Upload failed',
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        setFormError(null);
        try {
          await onSubmit(values);
        } catch (err) {
          setFormError(
            axios.isAxiosError(err)
              ? (err.response?.data?.error?.message ?? 'Save failed')
              : 'Save failed',
          );
        }
      })}
      noValidate
      className="space-y-1"
    >
      {formError && (
        <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
      )}
      <Input label="Name" error={errors.name?.message} {...register('name')} />
      <label className="mb-3 block text-sm text-slate-700">
        Description
        <textarea
          {...register('description')}
          rows={3}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Input
          label="Price"
          type="number"
          step="0.01"
          error={errors.price?.message}
          {...register('price')}
        />
        <Input label="Stock" type="number" error={errors.stock?.message} {...register('stock')} />
        <Input label="SKU" error={errors.sku?.message} {...register('sku')} />
        <label className="mb-3 block text-sm text-slate-700">
          Category
          <select
            {...register('categoryId')}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select…</option>
            {flatCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <span className="mt-1 block text-xs text-red-600">{errors.categoryId.message}</span>
          )}
        </label>
      </div>
      <label className="mb-3 block text-sm text-slate-700">
        Image
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="mt-1 block text-sm"
        />
        {uploading && <span className="text-xs text-slate-500">Uploading…</span>}
        {watch('imageUrl') && (
          <img src={watch('imageUrl')} alt="" className="mt-2 h-16 w-16 rounded-md object-cover" />
        )}
      </label>
      <Input label="or image URL" error={errors.imageUrl?.message} {...register('imageUrl')} />
      <Button type="submit" isLoading={isSubmitting} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}

export function AdminProductsPage() {
  usePageTitle('Admin: Products');
  const dispatch = useAppDispatch();
  const [q, setQ] = useState('');
  const { data, isLoading } = useProductList({ q: q || undefined, pageSize: 50 });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [createOpen, setCreateOpen] = useState(false);
  const [editSlug, setEditSlug] = useState<string | null>(null);
  const [editDefaults, setEditDefaults] = useState<Partial<ProductFormValues> | null>(null);

  async function openEdit(slug: string) {
    const product = await getProductBySlug(slug);
    setEditDefaults({
      name: product.name,
      description: product.description ?? '',
      price: Number(product.price),
      sku: product.sku,
      stock: product.stock,
      categoryId: product.categoryId,
      imageUrl: product.images[0]?.url ?? '',
    });
    setEditSlug(slug);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Products</h1>
        <Button onClick={() => setCreateOpen(true)}>New product</Button>
      </div>

      <input
        type="search"
        placeholder="Search products…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full max-w-xs rounded-md border border-slate-300 px-3 py-2 text-sm"
      />

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Product</th>
                <th className="px-4 py-2">Price</th>
                <th className="px-4 py-2">Stock</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.products.map((p) => (
                <tr key={p.id}>
                  <td className="flex items-center gap-2 px-4 py-2">
                    {p.images[0] && (
                      <img src={p.images[0].url} alt="" className="h-8 w-8 rounded object-cover" />
                    )}
                    {p.name}
                  </td>
                  <td className="px-4 py-2">${p.price}</td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      defaultValue={p.stock}
                      onBlur={(e) => {
                        const stock = Number(e.target.value);
                        if (stock !== p.stock && stock >= 0) {
                          updateProduct.mutate(
                            { id: p.id, input: { stock } },
                            {
                              onSuccess: () => dispatch(showToast('Stock updated', 'success')),
                            },
                          );
                        }
                      }}
                      className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
                    />
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => openEdit(p.slug)}
                      className="mr-3 text-blue-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${p.name}"?`)) {
                          deleteProduct.mutate(p.id, {
                            onSuccess: () => dispatch(showToast('Product deleted', 'success')),
                          });
                        }
                      }}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="New product">
        <ProductForm
          submitLabel="Create product"
          onSubmit={async (values) => {
            // See LoginPage.tsx for why this re-parses rather than passing `values` straight
            // through — productFormSchema's z.coerce fields make this one especially prone to it.
            await createProduct.mutateAsync(productFormSchema.parse(values));
            dispatch(showToast('Product created', 'success'));
            setCreateOpen(false);
          }}
        />
      </Modal>

      <Modal
        open={editSlug !== null}
        onOpenChange={(open) => !open && setEditSlug(null)}
        title="Edit product"
      >
        {editDefaults && (
          <ProductForm
            key={editSlug}
            defaultValues={editDefaults}
            submitLabel="Save changes"
            onSubmit={async (values) => {
              const product = data?.products.find((p) => p.slug === editSlug);
              if (!product) return;
              await updateProduct.mutateAsync({ id: product.id, input: values });
              dispatch(showToast('Product updated', 'success'));
              setEditSlug(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
