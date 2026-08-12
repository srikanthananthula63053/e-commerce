import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app';
import { resetDatabase, prisma } from '../helpers/db';
import { createCategory, createProduct } from '../helpers/fixtures';

// This is the actual exit criterion for Phase 8 ("Orders & Checkout"): concurrent
// checkouts against a low-stock item must never oversell. Verified manually via curl
// during that phase; automated here so it can't silently regress.
describe('checkout race condition', () => {
  beforeAll(resetDatabase);
  afterAll(resetDatabase);

  async function registerAndLogin(email: string) {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password: 'TestPass123!', name: 'Buyer' });
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'TestPass123!' });
    return login.body.data.accessToken as string;
  }

  it('lets exactly one of two concurrent checkouts succeed for the last unit of stock', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id, stock: 1, price: 50 });

    const [tokenA, tokenB] = await Promise.all([
      registerAndLogin('race-buyer-a@example.com'),
      registerAndLogin('race-buyer-b@example.com'),
    ]);

    await Promise.all([
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ productId: product.id, quantity: 1 }),
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ productId: product.id, quantity: 1 }),
    ]);

    const [resA, resB] = await Promise.all([
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${tokenA}`).send({}),
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${tokenB}`).send({}),
    ]);

    const statuses = [resA.status, resB.status].sort();
    // Exactly one 201 (succeeded) and one 409 (insufficient stock) — never two 201s.
    expect(statuses).toEqual([201, 409]);

    const failed = resA.status === 409 ? resA : resB;
    expect(failed.body.error.code).toBe('INSUFFICIENT_STOCK');

    const finalProduct = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(finalProduct.stock).toBe(0);

    const orderItemCount = await prisma.orderItem.count({ where: { productId: product.id } });
    expect(orderItemCount).toBe(1);
  });

  it('rolls back the whole transaction on failure — the loser keeps their cart item', async () => {
    const category = await createCategory();
    const product = await createProduct({ categoryId: category.id, stock: 1, price: 10 });

    const [tokenA, tokenB] = await Promise.all([
      registerAndLogin('race-buyer-c@example.com'),
      registerAndLogin('race-buyer-d@example.com'),
    ]);

    await Promise.all([
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ productId: product.id, quantity: 1 }),
      request(app)
        .post('/api/v1/cart/items')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ productId: product.id, quantity: 1 }),
    ]);

    const [resA] = await Promise.all([
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${tokenA}`).send({}),
      request(app).post('/api/v1/orders').set('Authorization', `Bearer ${tokenB}`).send({}),
    ]);

    const loserToken = resA.status === 409 ? tokenA : tokenB;
    const cart = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${loserToken}`);
    expect(cart.body.data.cart.itemCount).toBe(1);
  });
});
