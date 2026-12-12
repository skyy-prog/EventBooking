// Permissions and input checks that are decided before the database is touched.
import request from 'supertest';
import { app } from '../app';
import { DAY, eventInput, signIn } from './helpers/factories';

const id = '0123456789abcdef01234567';
const admin = signIn('admin').auth;
const user = signIn('user').auth;

const adminRoutes = [
  ['post', '/api/events'],
  ['put', `/api/events/${id}`],
  ['delete', `/api/events/${id}`],
  ['post', `/api/events/${id}/add-seats`],
] as const;

describe('admin routes', () => {
  it.each(adminRoutes)('%s %s needs a token', async (method, url) => {
    const res = await request(app)[method](url);

    expect(res.status).toBe(401);
  });

  it.each(adminRoutes)('%s %s rejects a normal user', async (method, url) => {
    const res = await request(app)[method](url).set(user);

    expect(res.status).toBe(403);
  });
});

describe('booking routes', () => {
  it.each([
    ['post', `/api/events/${id}/book`],
    ['get', '/api/bookings/me'],
    ['post', `/api/bookings/${id}/cancel`],
  ] as const)('%s %s needs a token', async (method, url) => {
    const res = await request(app)[method](url);

    expect(res.status).toBe(401);
  });

  it.each([0, -1, 1.5, '2', null])('rejects a ticket quantity of %p', async (tickets) => {
    const res = await request(app)
      .post(`/api/events/${id}/book`)
      .set(user)
      .send({ tickets });

    expect(res.status).toBe(400);
  });
});

describe('input checks', () => {
  it.each([
    ['unknown category', { category: 'party' }],
    ['negative price', { ticketPrice: -1 }],
    ['no seats', { totalSeats: 0 }],
    ['a start time in the past', { startsAt: new Date(Date.now() - DAY).toISOString() }],
    ['a non-web image link', { imageUrl: 'javascript:alert(1)' }],
  ])('rejects a new event with %s', async (_label, change) => {
    const res = await request(app)
      .post('/api/events')
      .set(admin)
      .send(eventInput(change));

    expect(res.status).toBe(400);
  });

  it('does not let an update change seat counts', async () => {
    const res = await request(app)
      .put(`/api/events/${id}`)
      .set(admin)
      .send({ availableSeats: 999 });

    expect(res.status).toBe(400);
  });

  it.each([0, -5, 2.5])('rejects adding %p seats', async (seats) => {
    const res = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set(admin)
      .send({ seats });

    expect(res.status).toBe(400);
  });

  it.each(['category=party', 'minPrice=-1', 'from=banana', 'limit=1000'])(
    'rejects the filter %s',
    async (query) => {
      const res = await request(app).get(`/api/events?${query}`);

      expect(res.status).toBe(400);
    },
  );

  it('answers 404 for a malformed event id', async () => {
    const res = await request(app).get('/api/events/not-an-id');

    expect(res.status).toBe(404);
  });
});
