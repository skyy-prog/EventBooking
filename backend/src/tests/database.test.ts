// Rules that only a real MongoDB can enforce.
import mongoose from 'mongoose';
import { Event } from '../models/Event';
import { User } from '../models/User';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/testDb';

const DUPLICATE_KEY = { code: 11000 };

const userData = { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' };

const eventData = {
  eventCode: 'ROCK-01',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert' as const,
  startsAt: new Date('2030-01-01T18:00:00Z'),
  ticketPrice: 50000,
  totalSeats: 100,
  availableSeats: 100,
};

// The first run downloads a MongoDB binary, which can take a few minutes.
beforeAll(startTestDB, 300_000);
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('unique indexes', () => {
  it('rejects a second user with the same email in different case', async () => {
    await User.create(userData);

    await expect(
      User.create({ ...userData, email: 'ASHA@example.com' }),
    ).rejects.toMatchObject(DUPLICATE_KEY);
  });

  it('rejects a second event with the same code in different case', async () => {
    await Event.create(eventData);

    await expect(
      Event.create({ ...eventData, eventCode: 'rock-01' }),
    ).rejects.toMatchObject(DUPLICATE_KEY);
  });

  it('rejects changing an event code to one already in use', async () => {
    await Event.create(eventData);
    const other = await Event.create({ ...eventData, eventCode: 'JAZZ-01' });

    await expect(
      Event.updateOne({ _id: other._id }, { eventCode: 'rock-01' }),
    ).rejects.toMatchObject(DUPLICATE_KEY);
  });
});

describe('stored data', () => {
  it('does not return the password hash from a normal query', async () => {
    await User.create(userData);

    const user = await User.findOne({ email: userData.email });

    expect(user?.passwordHash).toBeUndefined();
  });
});

describe('transactions', () => {
  it('undoes every write when the transaction fails', async () => {
    const failing = mongoose.connection.transaction(async (session) => {
      await User.create([userData], { session });
      throw new Error('abort');
    });

    await expect(failing).rejects.toThrow('abort');
    expect(await User.countDocuments()).toBe(0);
  });
});
