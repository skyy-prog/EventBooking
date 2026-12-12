import request from 'supertest';
import { app } from '../app';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { Seat } from '../models/Seat';
import { createEvent, signIn } from './helpers/factories';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/testDb';

beforeAll(startTestDB, 300_000);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDB();
});
afterAll(stopTestDB);

describe('seat-level booking', () => {
  it('generates procedural venue layout and seats on GET /api/events/:id/seats', async () => {
    const event = await createEvent({ totalSeats: 60, ticketPrice: 100000 });

    const res = await request(app).get(`/api/events/${event.id}/seats`);

    expect(res.status).toBe(200);
    expect(res.body.data.layout.sections.length).toBeGreaterThanOrEqual(3);
    expect(res.body.data.seats).toHaveLength(60);
    expect(res.body.data.seats[0]).toMatchObject({
      section: 'Front Row',
      status: 'available',
    });
  });

  it('allows only one winner (200) and rejects the other (409) on simultaneous holds', async () => {
    const event = await createEvent({ totalSeats: 20 });
    const seatsRes = await request(app).get(`/api/events/${event.id}/seats`);
    const seatId = seatsRes.body.data.seats[0]._id as string;

    const alice = signIn();
    const bob = signIn();

    const [resA, resB] = await Promise.all([
      request(app).post(`/api/events/${event.id}/seats/hold`).set(alice.auth).send({ seatId }),
      request(app).post(`/api/events/${event.id}/seats/hold`).set(bob.auth).send({ seatId }),
    ]);

    expect([resA.status, resB.status].sort()).toEqual([200, 409]);
  });

  it('holds, releases, and allows expired holds to be reclaimed', async () => {
    const event = await createEvent({ totalSeats: 20 });
    const seatsRes = await request(app).get(`/api/events/${event.id}/seats`);
    const seatId = seatsRes.body.data.seats[0]._id as string;

    const alice = signIn();
    const bob = signIn();

    const holdRes = await request(app)
      .post(`/api/events/${event.id}/seats/hold`)
      .set(alice.auth)
      .send({ seatIds: [seatId] });
    expect(holdRes.status).toBe(200);

    // Expire hold manually in DB
    await Seat.updateOne(
      { _id: seatId },
      { $set: { holdExpiresAt: new Date(Date.now() - 5000) } },
    );

    const bobHold = await request(app)
      .post(`/api/events/${event.id}/seats/hold`)
      .set(bob.auth)
      .send({ seatIds: [seatId] });
    expect(bobHold.status).toBe(200);

    const releaseRes = await request(app)
      .post(`/api/events/${event.id}/seats/release`)
      .set(bob.auth)
      .send({ seatIds: [seatId] });
    expect(releaseRes.status).toBe(200);
    expect((await Seat.findById(seatId))!.status).toBe('available');
  });

  it('confirms held seats inside a transaction and releases them on cancellation', async () => {
    const event = await createEvent({ totalSeats: 30, ticketPrice: 50000 });
    const seatsRes = await request(app).get(`/api/events/${event.id}/seats`);
    const seatA = seatsRes.body.data.seats[0]._id as string;
    const seatB = seatsRes.body.data.seats[1]._id as string;

    const alice = signIn();
    await request(app)
      .post(`/api/events/${event.id}/seats/hold`)
      .set(alice.auth)
      .send({ seatIds: [seatA, seatB] })
      .expect(200);

    const bookRes = await request(app)
      .post('/api/bookings')
      .set(alice.auth)
      .send({ eventId: event.id, seatIds: [seatA, seatB] });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.tickets).toBe(2);
    expect(bookRes.body.data.seats).toHaveLength(2);
    expect((await Event.findById(event.id))!.availableSeats).toBe(28);

    // Cancel booking releases the seats
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
      .set(alice.auth);
    expect(cancelRes.status).toBe(200);
    expect((await Event.findById(event.id))!.availableSeats).toBe(30);
    expect((await Seat.findById(seatA))!.status).toBe('available');
    expect((await Booking.findById(bookRes.body.data._id))!.status).toBe('cancelled');
  });

  it('rejects checkout with 409 if seat hold expired', async () => {
    const event = await createEvent({ totalSeats: 20 });
    const seatsRes = await request(app).get(`/api/events/${event.id}/seats`);
    const seatId = seatsRes.body.data.seats[0]._id as string;

    const alice = signIn();
    await request(app)
      .post(`/api/events/${event.id}/seats/hold`)
      .set(alice.auth)
      .send({ seatIds: [seatId] })
      .expect(200);

    await Seat.updateOne(
      { _id: seatId },
      { $set: { holdExpiresAt: new Date(Date.now() - 1000) } },
    );

    const res = await request(app)
      .post('/api/bookings')
      .set(alice.auth)
      .send({ eventId: event.id, seatIds: [seatId] });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('HOLD_EXPIRED');
  });
});
