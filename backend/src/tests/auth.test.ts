// Registration and login against a real database.
import request from 'supertest';
import { app } from '../app';
import { User } from '../models/User';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/testDb';

const valid = { name: 'Asha', email: 'asha@example.com', password: 'password123' };

const register = (body: object = valid) =>
  request(app).post('/api/auth/register').send(body);
const login = (email: string, password: string) =>
  request(app).post('/api/auth/login').send({ email, password });

beforeAll(startTestDB, 300_000);
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without the password hash', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ email: valid.email, role: 'user' });
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('stores a bcrypt hash, not the password', async () => {
    await register();

    const user = await User.findOne({ email: valid.email }).select('+passwordHash');

    expect(user?.passwordHash).not.toBe(valid.password);
    expect(user?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('ignores a role sent by the client', async () => {
    const res = await register({ ...valid, role: 'admin' });

    expect(res.body.data.user.role).toBe('user');
  });

  it('rejects an email that is already registered', async () => {
    await register();

    const res = await register({ ...valid, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for the correct password', async () => {
    await register();

    const res = await login('Asha@example.com', valid.password);

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register();

    const wrongPassword = await login(valid.email, 'wrong-password');
    const unknownEmail = await login('nobody@example.com', valid.password);

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });
});
