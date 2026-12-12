import request from 'supertest';
import { app } from '../app';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { createEvent, DAY, signIn } from './helpers/factories';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/testDb';

beforeAll(startTestDB, 300_000);
afterEach(async () => {
  jest.restoreAllMocks();
  await clearTestDB();
});
afterAll(stopTestDB);

const book = (eventId: string, tickets: number, who = signIn()) =>
  request(app).post(`/api/events/${eventId}/book`).set(who.auth).send({ tickets });
const cancel = (bookingId: string, who: ReturnType<typeof signIn>) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set(who.auth);
const seatsLeft = async (id: string) => (await Event.findById(id))!.availableSeats;

describe('booking', () => {
  it('stores the booking, the total price and removes the seats', async () => {
    const event = await createEvent({ totalSeats: 10, ticketPrice: 45000 });

    const res = await book(event.id, 3);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      tickets: 3,
      ticketPriceAtBooking: 45000,
      totalPrice: 135000,
      status: 'confirmed',
    });
    expect(await seatsLeft(event.id)).toBe(7);
  });

  it('refuses more tickets than are available and changes nothing', async () => {
    const event = await createEvent({ totalSeats: 2 });

    const res = await book(event.id, 3);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect(await seatsLeft(event.id)).toBe(2);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('refuses an event that has started', async () => {
    const event = await createEvent({ startsAt: new Date(Date.now() - DAY) });

    const res = await book(event.id, 1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('gives back the seats if saving the booking fails', async () => {
    const event = await createEvent({ totalSeats: 10 });
    jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('disk full'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await book(event.id, 2);

    expect(res.status).toBe(500);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('keeps the original price after the event price changes', async () => {
    const event = await createEvent({ ticketPrice: 10000 });
    const me = signIn();
    await book(event.id, 2, me);
    await Event.updateOne({ _id: event.id }, { ticketPrice: 99000 });

    const res = await request(app).get('/api/bookings/me').set(me.auth);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      ticketPriceAtBooking: 10000,
      totalPrice: 20000,
      event: { name: 'Rock Night' },
    });
  });

  it('shows people only their own bookings', async () => {
    const event = await createEvent();
    await book(event.id, 1);

    const res = await request(app).get('/api/bookings/me').set(signIn().auth);

    expect(res.body.data).toEqual([]);
  });
});

describe('cancelling', () => {
  async function bookedEvent() {
    const event = await createEvent({ totalSeats: 10 });
    const me = signIn();
    const res = await book(event.id, 4, me);
    return { event, me, bookingId: res.body.data._id as string };
  }

  it('cancels and returns the seats', async () => {
    const { event, me, bookingId } = await bookedEvent();

    const res = await cancel(bookingId, me);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('only lets the owner cancel', async () => {
    const { event, bookingId } = await bookedEvent();

    const res = await cancel(bookingId, signIn('admin'));

    expect(res.status).toBe(403);
    expect(await seatsLeft(event.id)).toBe(6);
  });

  it('cannot be cancelled twice', async () => {
    const { event, me, bookingId } = await bookedEvent();
    await cancel(bookingId, me);

    const res = await cancel(bookingId, me);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('is refused once the event has started', async () => {
    const { event, me, bookingId } = await bookedEvent();
    await Event.updateOne({ _id: event.id }, { startsAt: new Date(Date.now() - DAY) });

    const res = await cancel(bookingId, me);

    expect(res.status).toBe(409);
    expect((await Booking.findById(bookingId))!.status).toBe('confirmed');
    expect(await seatsLeft(event.id)).toBe(6);
  });
});

describe('simultaneous requests', () => {
  it('sells 5 seats only once when two people ask for 4 each', async () => {
    const event = await createEvent({ totalSeats: 5 });

    const results = await Promise.all([book(event.id, 4), book(event.id, 4)]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seatsLeft(event.id)).toBe(1);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('never oversells under a rush', async () => {
    const event = await createEvent({ totalSeats: 5 });

    const results = await Promise.all(
      Array.from({ length: 12 }, () => book(event.id, 1)),
    );

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(await seatsLeft(event.id)).toBe(0);
  }, 30_000);

  it('returns seats once when cancel is sent many times together', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const me = signIn();
    const booking = await book(event.id, 4, me);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => cancel(booking.body.data._id, me)),
    );

    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await seatsLeft(event.id)).toBe(10);
  }, 30_000);
});
