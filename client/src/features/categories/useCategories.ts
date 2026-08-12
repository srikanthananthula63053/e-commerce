import { useQuery } from '@tanstack/react-query';
import * as categoriesApi from './categoriesApi';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: categoriesApi.listCategories });
}
