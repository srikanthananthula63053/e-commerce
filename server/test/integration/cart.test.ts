import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app';
import { resetDatabase } from '../helpers/db';
import { createCategory, createProduct } from '../helpers/fixtures';

describe('cart', () => {
  beforeAll(resetDatabase);
  afterAll(resetDatabase);

  it('lets a guest add items via a cart cookie, without an account', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id, stock: 5, price: 20 });

    const agent = request.agent(app);
    const add = await agent.post('/api/v1/cart/items').send({ productId: product.id, quantity: 2 });

    expect(add.status).toBe(201);
    expect(add.body.data.cart.itemCount).toBe(2);
    expect(add.body.data.cart.subtotal).toBe(40);

    const get = await agent.get('/api/v1/cart');
    expect(get.body.data.cart.itemCount).toBe(2);
  });

  it('rejects adding more than available stock', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id, stock: 2, price: 10 });

    const agent = request.agent(app);
    const res = await agent.post('/api/v1/cart/items').send({ productId: product.id, quantity: 5 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
  });

  it('merges a guest cart into the user cart on login, summing quantities', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id, stock: 10, price: 15 });

    const agent = request.agent(app);
    await agent.post('/api/v1/cart/items').send({ productId: product.id, quantity: 1 });

    const registered = await agent
      .post('/api/v1/auth/register')
      .send({ email: 'cart-merge@example.com', password: 'TestPass123!', name: 'Merger' });
    const token = registered.body.data.accessToken as string;

    // /cart/merge requires a Bearer token (not just the guest cart cookie) — the
    // frontend calls it right after login/register succeeds, once it has one.
    const merged = await agent.post('/api/v1/cart/merge').set('Authorization', `Bearer ${token}`);
    expect(merged.status).toBe(200);
    expect(merged.body.data.cart.itemCount).toBe(1);

    const after = await agent.get('/api/v1/cart').set('Authorization', `Bearer ${token}`);
    expect(after.body.data.cart.itemCount).toBe(1);
  });
});
