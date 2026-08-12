import { Prisma } from '../generated/prisma/client';
import { prisma } from '../config/prisma';
import type { ProductModel, ProductVariantModel } from '../generated/prisma/models';

export function findVariantById(id: string): Promise<ProductVariantModel | null> {
  return prisma.productVariant.findUnique({ where: { id } });
}

export interface ProductFilters {
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface ListProductsOptions extends ProductFilters {
  page: number;
  pageSize: number;
  sort: ProductSort;
  q?: string;
}

const productListInclude = {
  images: { orderBy: { position: 'asc' as const }, take: 1 },
  category: true,
} satisfies Prisma.ProductInclude;

function buildWhere(filters: ProductFilters): Prisma.ProductWhereInput {
  return {
    isActive: true,
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? {
          price: {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          },
        }
      : {}),
    ...(filters.inStock !== undefined
      ? filters.inStock
        ? { stock: { gt: 0 } }
        : { stock: { lte: 0 } }
      : {}),
  };
}

function sortToOrderBy(sort: ProductSort): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case 'price_asc':
      return { price: 'asc' };
    case 'price_desc':
      return { price: 'desc' };
    case 'name_asc':
      return { name: 'asc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}

// The `search` column is Unsupported (raw tsvector), so it isn't queryable through
// Prisma's normal filter API — a search term routes through raw SQL instead, which
// determines the matching + ranked ID order, then a normal Prisma query hydrates
// those IDs with the full include shape. Keeps a single uniform return shape either way.
async function searchProductIds(
  q: string,
  filters: ProductFilters,
  page: number,
  pageSize: number,
): Promise<{ ids: string[]; total: number }> {
  const conditions: Prisma.Sql[] = [
    Prisma.sql`"isActive" = true`,
    Prisma.sql`"search" @@ plainto_tsquery('english', ${q})`,
  ];

  if (filters.categoryId) {
    conditions.push(Prisma.sql`"categoryId" = ${filters.categoryId}`);
  }
  if (filters.minPrice !== undefined) {
    conditions.push(Prisma.sql`"price" >= ${filters.minPrice}`);
  }
  if (filters.maxPrice !== undefined) {
    conditions.push(Prisma.sql`"price" <= ${filters.maxPrice}`);
  }
  if (filters.inStock !== undefined) {
    conditions.push(filters.inStock ? Prisma.sql`"stock" > 0` : Prisma.sql`"stock" <= 0`);
  }

  const where = Prisma.join(conditions, ' AND ');

  const rows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT "id" FROM "Product"
    WHERE ${where}
    ORDER BY ts_rank("search", plainto_tsquery('english', ${q})) DESC, "createdAt" DESC
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
  `);

  const [{ count }] = await prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
    SELECT COUNT(*)::bigint AS count FROM "Product" WHERE ${where}
  `);

  return { ids: rows.map((r) => r.id), total: Number(count) };
}

export async function findMany(options: ListProductsOptions) {
  const { page, pageSize, sort, q, ...filters } = options;

  if (q) {
    const { ids, total } = await searchProductIds(q, filters, page, pageSize);
    if (ids.length === 0) return { products: [], total };

    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      include: productListInclude,
    });
    // `findMany` with `id: { in }` doesn't preserve order — re-sort to match rank order.
    const byId = new Map(products.map((p) => [p.id, p]));
    return { products: ids.map((id) => byId.get(id)!).filter(Boolean), total };
  }

  const where = buildWhere(filters);
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: sortToOrderBy(sort),
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: productListInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
}

export function findBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { position: 'asc' } },
      variants: true,
      category: true,
    },
  });
}

export function findById(id: string): Promise<ProductModel | null> {
  return prisma.product.findUnique({ where: { id } });
}

export function findBySku(sku: string): Promise<ProductModel | null> {
  return prisma.product.findUnique({ where: { sku } });
}

export async function existsBySlug(slug: string): Promise<boolean> {
  const count = await prisma.product.count({ where: { slug } });
  return count > 0;
}

export async function existsBySku(sku: string): Promise<boolean> {
  const count = await prisma.product.count({ where: { sku } });
  return count > 0;
}

export function findRelated(productId: string, categoryId: string, limit: number) {
  return prisma.product.findMany({
    where: { categoryId, isActive: true, id: { not: productId } },
    include: productListInclude,
    take: limit,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getRatingSummary(
  productId: string,
): Promise<{ average: number | null; count: number }> {
  const result = await prisma.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: true,
  });
  return { average: result._avg.rating, count: result._count };
}

export interface CreateProductData {
  name: string;
  slug: string;
  description?: string;
  price: number;
  sku: string;
  stock: number;
  categoryId: string;
  images?: { url: string; position: number }[];
  variants?: { name: string; value: string; stock: number; priceDelta: number }[];
}

export function create(data: CreateProductData) {
  const { images, variants, ...rest } = data;
  return prisma.product.create({
    data: {
      ...rest,
      images: images ? { create: images } : undefined,
      variants: variants ? { create: variants } : undefined,
    },
    include: { images: true, variants: true, category: true },
  });
}

export interface UpdateProductData {
  name?: string;
  slug?: string;
  description?: string;
  price?: number;
  sku?: string;
  stock?: number;
  categoryId?: string;
  images?: { url: string; position: number }[];
  variants?: { name: string; value: string; stock: number; priceDelta: number }[];
}

export async function update(id: string, data: UpdateProductData) {
  const { images, variants, ...rest } = data;

  return prisma.$transaction(async (tx) => {
    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
    }
    if (variants) {
      await tx.productVariant.deleteMany({ where: { productId: id } });
    }

    return tx.product.update({
      where: { id },
      data: {
        ...rest,
        images: images ? { create: images } : undefined,
        variants: variants ? { create: variants } : undefined,
      },
      include: { images: true, variants: true, category: true },
    });
  });
}

export function softDelete(id: string): Promise<ProductModel> {
  return prisma.product.update({
    where: { id },
    data: { isActive: false, deletedAt: new Date() },
  });
}
