import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app';
import { resetDatabase } from '../helpers/db';
import { createCategory, createProduct } from '../helpers/fixtures';

describe('product listing', () => {
  beforeAll(resetDatabase);
  afterAll(resetDatabase);

  describe('category filtering', () => {
    // Filtering by a parent category's slug does NOT currently roll up to its
    // children's products — this locks in that real behavior so a future change
    // to add rollup is a deliberate decision, not an accidental regression.
    it("returns only a child category's own products, never its parent's", async () => {
      const parent = await createCategory('Electronics Test');
      const child = await createCategory('Phones Test', { parentId: parent.id });
      const parentProduct = await createProduct({
        categoryId: parent.id,
        name: 'Parent-Only Widget',
      });
      const childProduct = await createProduct({ categoryId: child.id, name: 'Child-Only Widget' });

      const childRes = await request(app).get('/api/v1/products').query({ category: child.slug });
      expect(childRes.status).toBe(200);
      const childNames = childRes.body.data.products.map((p: { name: string }) => p.name);
      expect(childNames).toContain(childProduct.name);
      expect(childNames).not.toContain(parentProduct.name);

      const parentRes = await request(app).get('/api/v1/products').query({ category: parent.slug });
      expect(parentRes.status).toBe(200);
      const parentNames = parentRes.body.data.products.map((p: { name: string }) => p.name);
      expect(parentNames).toContain(parentProduct.name);
      expect(parentNames).not.toContain(childProduct.name);
    });

    it('404s for an unknown category slug', async () => {
      const res = await request(app).get('/api/v1/products').query({ category: 'does-not-exist' });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('CATEGORY_NOT_FOUND');
    });
  });

  describe('pagination', () => {
    it('slices results by page/pageSize and reports correct meta', async () => {
      const category = await createCategory('Pagination Test');
      for (let i = 0; i < 5; i += 1) {
        await createProduct({ categoryId: category.id, name: `Paginated Item ${i}` });
      }

      const page1 = await request(app)
        .get('/api/v1/products')
        .query({ category: category.slug, page: 1, pageSize: 2 });
      expect(page1.status).toBe(200);
      expect(page1.body.data.products).toHaveLength(2);
      expect(page1.body.meta).toMatchObject({ page: 1, pageSize: 2, totalItems: 5, totalPages: 3 });

      const page3 = await request(app)
        .get('/api/v1/products')
        .query({ category: category.slug, page: 3, pageSize: 2 });
      expect(page3.status).toBe(200);
      // 5 items at pageSize 2: page 3 holds only the remainder.
      expect(page3.body.data.products).toHaveLength(1);

      const page1Ids = page1.body.data.products.map((p: { id: string }) => p.id);
      const page3Ids = page3.body.data.products.map((p: { id: string }) => p.id);
      expect(page1Ids.some((id: string) => page3Ids.includes(id))).toBe(false);
    });
  });

  describe('sorting', () => {
    it('orders by price ascending and descending', async () => {
      const category = await createCategory('Sorting Test');
      await createProduct({ categoryId: category.id, name: 'Cheap Item', price: 10 });
      await createProduct({ categoryId: category.id, name: 'Mid Item', price: 50 });
      await createProduct({ categoryId: category.id, name: 'Pricey Item', price: 90 });

      const asc = await request(app)
        .get('/api/v1/products')
        .query({ category: category.slug, sort: 'price_asc' });
      expect(asc.body.data.products.map((p: { name: string }) => p.name)).toEqual([
        'Cheap Item',
        'Mid Item',
        'Pricey Item',
      ]);

      const desc = await request(app)
        .get('/api/v1/products')
        .query({ category: category.slug, sort: 'price_desc' });
      expect(desc.body.data.products.map((p: { name: string }) => p.name)).toEqual([
        'Pricey Item',
        'Mid Item',
        'Cheap Item',
      ]);
    });
  });
});
