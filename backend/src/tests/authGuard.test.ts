// Validation and access control. None of these reach the database.
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../app';
import { authenticate } from '../middlewares/authenticate';
import { errorHandler } from '../middlewares/errorHandler';
import { requireRole } from '../middlewares/requireRole';
import { signToken } from '../utils/jwt';

const valid = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

describe('request validation', () => {
  it.each([
    ['missing name', { ...valid, name: undefined }],
    ['blank name', { ...valid, name: '   ' }],
    ['invalid email', { ...valid, email: 'not-an-email' }],
    ['short password', { ...valid, password: 'short' }],
    ['password over 72 bytes', { ...valid, password: 'a'.repeat(73) }],
  ])('rejects registration with %s', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('rejects a login where the email is an object', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: 'password123' });

    expect(res.status).toBe(400);
  });
});

describe('authentication and roles', () => {
  // A small app with one admin-only route, to test the two middlewares.
  const guarded = express();
  guarded.get('/admin', authenticate, requireRole('admin'), (req, res) => {
    res.json({ data: req.user });
  });
  guarded.use(errorHandler);

  const get = (token?: string) => {
    const req = request(guarded).get('/admin');
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  it('rejects a request without a token', async () => {
    const res = await get();

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it.each([
    ['garbage', 'not-a-token'],
    ['signed with another secret', jwt.sign({ sub: '1', role: 'admin' }, 'x'.repeat(32))],
    [
      'expired',
      jwt.sign({ sub: '1', role: 'admin' }, process.env.JWT_SECRET!, { expiresIn: -10 }),
    ],
  ])('rejects a token that is %s', async (_label, token) => {
    const res = await get(token);

    expect(res.status).toBe(401);
  });

  it('forbids a normal user from an admin route', async () => {
    const res = await get(signToken({ id: 'u1', role: 'user' }));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin and exposes who they are', async () => {
    const res = await get(signToken({ id: 'a1', role: 'admin' }));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ id: 'a1', role: 'admin' });
  });
});
