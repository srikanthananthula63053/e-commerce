import * as productRepository from '../repositories/product.repository';
import * as categoryRepository from '../repositories/category.repository';
import { AppError } from '../utils/AppError';
import { generateUniqueSlug } from '../utils/slugify';
import type {
  ProductQuery,
  CreateProductInput,
  UpdateProductInput,
} from '../validators/product.validators';

const RELATED_PRODUCTS_LIMIT = 4;

export async function listProducts(query: ProductQuery) {
  let categoryId: string | undefined;

  if (query.category) {
    const category = await categoryRepository.findBySlug(query.category);
    if (!category) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'No category with that slug');
    }
    categoryId = category.id;
  }

  const { products, total } = await productRepository.findMany({
    page: query.page,
    pageSize: query.pageSize,
    sort: query.sort,
    q: query.q,
    categoryId,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    inStock: query.inStock,
  });

  return {
    products,
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems: total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    },
  };
}

export async function getProductBySlug(slug: string) {
  const product = await productRepository.findBySlug(slug);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that slug');
  }

  const [rating, related] = await Promise.all([
    productRepository.getRatingSummary(product.id),
    productRepository.findRelated(product.id, product.categoryId, RELATED_PRODUCTS_LIMIT),
  ]);

  return { ...product, rating, related };
}

async function assertCategoryExists(categoryId: string): Promise<void> {
  const category = await categoryRepository.findById(categoryId);
  if (!category) {
    throw new AppError(400, 'INVALID_CATEGORY', 'categoryId does not reference a category');
  }
}

export async function createProduct(input: CreateProductInput) {
  await assertCategoryExists(input.categoryId);

  if (await productRepository.existsBySku(input.sku)) {
    throw new AppError(409, 'SKU_IN_USE', 'A product with that SKU already exists');
  }

  const slug = await generateUniqueSlug(input.name, productRepository.existsBySlug);

  return productRepository.create({
    name: input.name,
    slug,
    description: input.description,
    price: input.price,
    sku: input.sku,
    stock: input.stock,
    categoryId: input.categoryId,
    images: input.images,
    variants: input.variants,
  });
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const existing = await productRepository.findById(id);
  if (!existing) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }

  if (input.categoryId !== undefined) {
    await assertCategoryExists(input.categoryId);
  }

  if (input.sku !== undefined && input.sku !== existing.sku) {
    if (await productRepository.existsBySku(input.sku)) {
      throw new AppError(409, 'SKU_IN_USE', 'A product with that SKU already exists');
    }
  }

  const slug =
    input.name !== undefined
      ? await generateUniqueSlug(input.name, async (candidate) => {
          if (candidate === existing.slug) return false;
          return productRepository.existsBySlug(candidate);
        })
      : undefined;

  return productRepository.update(id, {
    ...(input.name !== undefined ? { name: input.name, slug } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.sku !== undefined ? { sku: input.sku } : {}),
    ...(input.stock !== undefined ? { stock: input.stock } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.images !== undefined ? { images: input.images } : {}),
    ...(input.variants !== undefined ? { variants: input.variants } : {}),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  const existing = await productRepository.findById(id);
  if (!existing) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No product with that id');
  }
  await productRepository.softDelete(id);
}
