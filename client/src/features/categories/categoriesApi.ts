import { api } from '../../lib/axios';

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  children?: CategoryDTO[];
}

export async function listCategories(): Promise<CategoryDTO[]> {
  const res = await api.get<{ success: true; data: { categories: CategoryDTO[] } }>('/categories');
  return res.data.data.categories;
}
