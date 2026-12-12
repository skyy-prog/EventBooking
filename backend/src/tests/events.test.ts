import request from 'supertest';
import { app } from '../app';
import { Event } from '../models/Event';
import { createEvent, DAY, eventInput, signIn } from './helpers/factories';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/testDb';

const admin = signIn('admin').auth;

beforeAll(startTestDB, 300_000);
afterEach(clearTestDB);
afterAll(stopTestDB);

const create = (body: object) => request(app).post('/api/events').set(admin).send(body);
const codes = (res: request.Response) =>
  res.body.data.map((e: { eventCode: string }) => e.eventCode);

describe('managing events', () => {
  it('creates an event with every seat available', async () => {
    const res = await create(eventInput({ totalSeats: 40 }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ eventCode: 'ROCK-01', availableSeats: 40 });
  });

  it('rejects a duplicate event code', async () => {
    await createEvent();

    const res = await create(eventInput({ eventCode: 'rock-01' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('updates only the fields sent', async () => {
    const event = await createEvent({ description: 'Loud' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(admin)
      .send({ name: 'Rock Night II' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Rock Night II', description: 'Loud' });
  });

  it('rejects updating to a code already in use', async () => {
    await createEvent();
    const other = await createEvent({ eventCode: 'JAZZ-01' });

    const res = await request(app)
      .put(`/api/events/${other.id}`)
      .set(admin)
      .send({ eventCode: 'ROCK-01' });

    expect(res.status).toBe(409);
  });

  it('deletes an event without bookings', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set(admin);

    expect(res.status).toBe(204);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('keeps an event that has bookings', async () => {
    const event = await createEvent();
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(signIn().auth)
      .send({ tickets: 1 });

    const res = await request(app).delete(`/api/events/${event.id}`).set(admin);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('adds seats', async () => {
    const event = await createEvent({ totalSeats: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(admin)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ totalSeats: 60, availableSeats: 60 });
  });
});

describe('finding events', () => {
  beforeEach(async () => {
    const inDays = (days: number) => new Date(Date.now() + days * DAY);
    await createEvent({ eventCode: 'ROCK-01', startsAt: inDays(5), ticketPrice: 50000 });
    await createEvent({
      eventCode: 'TECH-01',
      name: 'Dev Summit',
      venue: 'Harbour Hall',
      category: 'conference',
      startsAt: inDays(20),
      ticketPrice: 200000,
    });
    await createEvent({ eventCode: 'OLD-01', startsAt: inDays(-5) });
  });

  it('lists upcoming events, soonest first', async () => {
    const res = await request(app).get('/api/events');

    expect(codes(res)).toEqual(['ROCK-01', 'TECH-01']);
    expect(res.body.meta).toMatchObject({ page: 1, total: 2 });
  });

  it('can include past events', async () => {
    const res = await request(app).get('/api/events?when=all');

    expect(res.body.meta.total).toBe(3);
  });

  it.each(['summit', 'HARBOUR'])('searches name and venue for %s', async (q) => {
    const res = await request(app).get(`/api/events/search?q=${q}`);

    expect(codes(res)).toEqual(['TECH-01']);
  });

  it('treats search text literally, not as a pattern', async () => {
    const res = await request(app).get('/api/events/search?q=.*');

    expect(res.body.data).toEqual([]);
  });

  it('filters by category and price', async () => {
    const byCategory = await request(app).get('/api/events?category=conference');
    const byPrice = await request(app).get('/api/events?maxPrice=100000');

    expect(codes(byCategory)).toEqual(['TECH-01']);
    expect(codes(byPrice)).toEqual(['ROCK-01']);
  });

  it('filters by date range', async () => {
    const from = new Date(Date.now() + 10 * DAY).toISOString();

    const res = await request(app).get(`/api/events?from=${from}`);

    expect(codes(res)).toEqual(['TECH-01']);
  });

  it('returns one event, or 404', async () => {
    const event = await Event.findOne({ eventCode: 'ROCK-01' });

    const found = await request(app).get(`/api/events/${event!.id}`);
    const missing = await request(app).get('/api/events/0123456789abcdef01234567');

    expect(found.body.data.name).toBe('Rock Night');
    expect(missing.status).toBe(404);
  });
});
