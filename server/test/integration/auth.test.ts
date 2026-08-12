import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app';
import { resetDatabase } from '../helpers/db';

describe('auth flow', () => {
  beforeAll(resetDatabase);
  afterAll(resetDatabase);

  const email = 'integration-test@example.com';
  const password = 'TestPass123!';

  it('registers a new account', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password, name: 'Integration Test' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.accessToken).toBeTruthy();
    // passwordHash must never leak into the API response.
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects a duplicate registration', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password, name: 'Integration Test' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('rejects registration with an invalid payload', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', name: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie']?.[0]).toMatch(/refreshToken=/);
  });

  it('rejects login with the wrong password, without revealing which field was wrong', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'WrongPassword1!' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns the current user for /auth/me with a valid token, 401 without', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password });
    const token = login.body.data.accessToken;

    const authed = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(authed.status).toBe(200);
    expect(authed.body.data.user.email).toBe(email);

    const unauthed = await request(app).get('/api/v1/auth/me');
    expect(unauthed.status).toBe(401);
  });

  it('rotates the refresh token and rejects reuse of the old one', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password });
    const cookie = login.headers['set-cookie'][0];

    const refreshed = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).toBe(200);

    // Reusing the original (now-rotated) cookie must fail.
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSE_DETECTED');
  });
});

describe('admin role gating', () => {
  beforeAll(resetDatabase);
  afterAll(resetDatabase);

  it('blocks /users for anonymous and customer requests, allows admin', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'gate-customer@example.com', password: 'TestPass123!', name: 'Customer' });
    const customerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'gate-customer@example.com', password: 'TestPass123!' });
    const customerToken = customerLogin.body.data.accessToken;

    const anon = await request(app).get('/api/v1/users');
    expect(anon.status).toBe(401);

    const asCustomer = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(asCustomer.status).toBe(403);

    const { prisma } = await import('../helpers/db');
    await prisma.user.update({
      where: { email: 'gate-customer@example.com' },
      data: { role: 'ADMIN' },
    });
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'gate-customer@example.com', password: 'TestPass123!' });
    const adminToken = adminLogin.body.data.accessToken;

    const asAdmin = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(asAdmin.status).toBe(200);
  });
});
