import { prisma } from '../config/prisma';
import type { CategoryModel } from '../generated/prisma/models';

// Returns the category tree: top-level categories with their immediate children nested.
// The schema supports arbitrary-depth nesting, but the product surface only uses two
// levels (see prisma/seed.ts), so that's all this needs to materialize for now.
export function findTree() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { name: 'asc' },
    include: { children: { orderBy: { name: 'asc' } } },
  });
}

export function findById(id: string): Promise<CategoryModel | null> {
  return prisma.category.findUnique({ where: { id } });
}

export function findBySlug(slug: string) {
  return prisma.category.findUnique({
    where: { slug },
    include: { children: { orderBy: { name: 'asc' } } },
  });
}

export async function existsBySlug(slug: string): Promise<boolean> {
  const count = await prisma.category.count({ where: { slug } });
  return count > 0;
}

export function countChildren(id: string): Promise<number> {
  return prisma.category.count({ where: { parentId: id } });
}

export function countProducts(id: string): Promise<number> {
  return prisma.product.count({ where: { categoryId: id } });
}

export interface CreateCategoryData {
  name: string;
  slug: string;
  parentId?: string | null;
}

export function create(data: CreateCategoryData): Promise<CategoryModel> {
  return prisma.category.create({ data });
}

export interface UpdateCategoryData {
  name?: string;
  slug?: string;
  parentId?: string | null;
}

export function update(id: string, data: UpdateCategoryData): Promise<CategoryModel> {
  return prisma.category.update({ where: { id }, data });
}

export function remove(id: string): Promise<CategoryModel> {
  return prisma.category.delete({ where: { id } });
}
