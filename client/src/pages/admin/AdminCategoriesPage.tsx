import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { useCategories } from '../../features/categories/useCategories';
import {
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '../../features/admin/useAdminCategories';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/slices/uiSlice';
import { usePageTitle } from '../../hooks/usePageTitle';
import type { CategoryDTO } from '../../features/categories/categoriesApi';

interface CategoryFormValues {
  name: string;
}

function CategoryForm({
  defaultName,
  onSubmit,
}: {
  defaultName?: string;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CategoryFormValues>({ defaultValues: { name: defaultName ?? '' } });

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
    >
      {formError && (
        <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
      )}
      <Input label="Name" {...register('name', { required: true })} />
      <Button type="submit" isLoading={isSubmitting} className="w-full">
        Save
      </Button>
    </form>
  );
}

export function AdminCategoriesPage() {
  usePageTitle('Admin: Categories');
  const dispatch = useAppDispatch();
  const { data: categories, isLoading } = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [addingChildOf, setAddingChildOf] = useState<string | null>(null);
  const [creatingTopLevel, setCreatingTopLevel] = useState(false);
  const [editing, setEditing] = useState<CategoryDTO | null>(null);

  async function handleDelete(cat: CategoryDTO) {
    if (!confirm(`Delete "${cat.name}"?`)) return;
    try {
      await deleteCategory.mutateAsync(cat.id);
      dispatch(showToast('Category deleted', 'success'));
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? (err.response?.data?.error?.message ?? 'Could not delete category')
        : 'Could not delete category';
      dispatch(showToast(message, 'error'));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Categories</h1>
        <Button onClick={() => setCreatingTopLevel(true)}>New top-level category</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <ul className="space-y-3">
          {categories?.map((cat) => (
            <li key={cat.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-900">{cat.name}</span>
                <div className="flex gap-3 text-sm">
                  <button
                    onClick={() => setAddingChildOf(cat.id)}
                    className="text-blue-600 hover:underline"
                  >
                    + Subcategory
                  </button>
                  <button onClick={() => setEditing(cat)} className="text-blue-600 hover:underline">
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cat)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {cat.children && cat.children.length > 0 && (
                <ul className="mt-2 space-y-1 border-l border-slate-200 pl-4">
                  {cat.children.map((child) => (
                    <li key={child.id} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{child.name}</span>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setEditing(child)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(child)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={creatingTopLevel} onOpenChange={setCreatingTopLevel} title="New category">
        <CategoryForm
          onSubmit={async (values) => {
            await createCategory.mutateAsync(values);
            dispatch(showToast('Category created', 'success'));
            setCreatingTopLevel(false);
          }}
        />
      </Modal>

      <Modal
        open={addingChildOf !== null}
        onOpenChange={(open) => !open && setAddingChildOf(null)}
        title="New subcategory"
      >
        <CategoryForm
          onSubmit={async (values) => {
            await createCategory.mutateAsync({ ...values, parentId: addingChildOf });
            dispatch(showToast('Subcategory created', 'success'));
            setAddingChildOf(null);
          }}
        />
      </Modal>

      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Edit category"
      >
        {editing && (
          <CategoryForm
            defaultName={editing.name}
            onSubmit={async (values) => {
              await updateCategory.mutateAsync({ id: editing.id, input: values });
              dispatch(showToast('Category updated', 'success'));
              setEditing(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
