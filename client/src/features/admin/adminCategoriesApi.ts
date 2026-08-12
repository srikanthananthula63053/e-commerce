import { api } from '../../lib/axios';
import type { CategoryDTO } from '../categories/categoriesApi';

export interface CategoryFormInput {
  name: string;
  parentId?: string | null;
}

export async function createCategory(input: CategoryFormInput): Promise<CategoryDTO> {
  const res = await api.post<{ success: true; data: { category: CategoryDTO } }>(
    '/categories',
    input,
  );
  return res.data.data.category;
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryFormInput>,
): Promise<CategoryDTO> {
  const res = await api.put<{ success: true; data: { category: CategoryDTO } }>(
    `/categories/${id}`,
    input,
  );
  return res.data.data.category;
}

export async function deleteCategory(id: string): Promise<void> {
  await api.delete(`/categories/${id}`);
}
