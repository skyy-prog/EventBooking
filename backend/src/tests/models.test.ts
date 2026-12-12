// Schema rules that can be checked without a database.
import { Types } from 'mongoose';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { User } from '../models/User';

const userData = { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' };

const eventData = {
  eventCode: 'ROCK-01',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: new Date('2030-01-01T18:00:00Z'),
  ticketPrice: 50000,
  totalSeats: 100,
  availableSeats: 100,
};

const bookingData = {
  user: new Types.ObjectId(),
  event: new Types.ObjectId(),
  tickets: 2,
  ticketPriceAtBooking: 50000,
  totalPrice: 100000,
};

describe('User schema', () => {
  it('accepts valid data and defaults to the "user" role', async () => {
    const user = new User(userData);

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user.role).toBe('user');
  });

  it('stores the email trimmed and in lowercase', () => {
    const user = new User({ ...userData, email: '  Asha@Example.COM ' });

    expect(user.email).toBe('asha@example.com');
  });

  it.each(['name', 'email', 'passwordHash'])('requires %s', async (field) => {
    const user = new User({ ...userData, [field]: undefined });

    await expect(user.validate()).rejects.toThrow(field);
  });

  it('rejects an unknown role', async () => {
    const user = new User({ ...userData, role: 'owner' });

    await expect(user.validate()).rejects.toThrow('role');
  });

  it('never includes the password hash in JSON', () => {
    const json = new User(userData).toJSON();

    expect(json).not.toHaveProperty('passwordHash');
  });
});

describe('Event schema', () => {
  it('accepts valid data and is not featured by default', async () => {
    const event = new Event(eventData);

    await expect(event.validate()).resolves.toBeUndefined();
    expect(event.isFeatured).toBe(false);
  });

  it('stores the event code in uppercase', () => {
    const event = new Event({ ...eventData, eventCode: ' rock-01 ' });

    expect(event.eventCode).toBe('ROCK-01');
  });

  it.each([
    ['category', 'party'],
    ['ticketPrice', -1],
    ['ticketPrice', 99.5],
    ['availableSeats', -1],
    ['availableSeats', 2.5],
    ['totalSeats', -1],
  ])('rejects %s = %s', async (field, value) => {
    const event = new Event({ ...eventData, [field]: value });

    await expect(event.validate()).rejects.toThrow(field);
  });
});

describe('Booking schema', () => {
  it('accepts valid data and starts as confirmed', async () => {
    const booking = new Booking(bookingData);

    await expect(booking.validate()).resolves.toBeUndefined();
    expect(booking.status).toBe('confirmed');
  });

  it.each([0, -1, 1.5])('rejects %s tickets', async (tickets) => {
    const booking = new Booking({ ...bookingData, tickets });

    await expect(booking.validate()).rejects.toThrow('tickets');
  });
});
