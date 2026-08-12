import * as categoryRepository from '../repositories/category.repository';
import { AppError } from '../utils/AppError';
import { generateUniqueSlug } from '../utils/slugify';
import type { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validators';

export function listCategories() {
  return categoryRepository.findTree();
}

export async function getCategoryBySlug(slug: string) {
  const category = await categoryRepository.findBySlug(slug);
  if (!category) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'No category with that slug');
  }
  return category;
}

async function assertParentExists(parentId: string | null | undefined): Promise<void> {
  if (!parentId) return;
  const parent = await categoryRepository.findById(parentId);
  if (!parent) {
    throw new AppError(400, 'INVALID_PARENT_CATEGORY', 'parentId does not reference a category');
  }
}

export async function createCategory(input: CreateCategoryInput) {
  await assertParentExists(input.parentId);
  const slug = await generateUniqueSlug(input.name, categoryRepository.existsBySlug);
  return categoryRepository.create({
    name: input.name,
    slug,
    parentId: input.parentId ?? null,
  });
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const existing = await categoryRepository.findById(id);
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'No category with that id');
  }

  if (input.parentId !== undefined) {
    if (input.parentId === id) {
      throw new AppError(400, 'INVALID_PARENT_CATEGORY', 'A category cannot be its own parent');
    }
    await assertParentExists(input.parentId);
  }

  const slug =
    input.name !== undefined
      ? await generateUniqueSlug(input.name, async (candidate) => {
          if (candidate === existing.slug) return false; // unchanged name, keep the same slug
          return categoryRepository.existsBySlug(candidate);
        })
      : undefined;

  return categoryRepository.update(id, {
    ...(input.name !== undefined ? { name: input.name, slug } : {}),
    ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const existing = await categoryRepository.findById(id);
  if (!existing) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'No category with that id');
  }

  const [childCount, productCount] = await Promise.all([
    categoryRepository.countChildren(id),
    categoryRepository.countProducts(id),
  ]);

  if (childCount > 0) {
    throw new AppError(409, 'CATEGORY_HAS_CHILDREN', 'Reassign or delete subcategories first');
  }
  if (productCount > 0) {
    throw new AppError(409, 'CATEGORY_HAS_PRODUCTS', 'Reassign or remove products first');
  }

  await categoryRepository.remove(id);
}
