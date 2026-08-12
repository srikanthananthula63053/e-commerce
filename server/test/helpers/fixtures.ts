import { prisma } from '../../src/config/prisma';
import { slugify } from '../../src/utils/slugify';

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

export async function createCategory(
  name = unique('category'),
  options: { parentId?: string } = {},
) {
  return prisma.category.create({
    data: { name, slug: slugify(name), parentId: options.parentId },
  });
}

export async function createProduct(overrides: {
  categoryId: string;
  stock?: number;
  price?: number;
  name?: string;
}) {
  const name = overrides.name ?? unique('product');
  return prisma.product.create({
    data: {
      name,
      slug: slugify(name),
      price: overrides.price ?? 25,
      sku: unique('SKU'),
      stock: overrides.stock ?? 10,
      categoryId: overrides.categoryId,
    },
  });
}
