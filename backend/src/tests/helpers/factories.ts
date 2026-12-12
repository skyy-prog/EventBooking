import { Types } from 'mongoose';
import { Event } from '../../models/Event';
import type { UserRole } from '../../types/auth';
import { signToken } from '../../utils/jwt';

export const DAY = 24 * 60 * 60 * 1000;

// A signed-in person. The API trusts the token, so no user record is needed.
export function signIn(role: UserRole = 'user') {
  const id = new Types.ObjectId().toString();
  return { id, auth: { Authorization: `Bearer ${signToken({ id, role })}` } };
}

export function eventInput(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: 'ROCK-01',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert' as const,
    startsAt: new Date(Date.now() + 30 * DAY).toISOString(),
    ticketPrice: 50000,
    totalSeats: 100,
    ...overrides,
  };
}

// Writes straight to the database, so tests can also create past events.
export function createEvent(overrides: Record<string, unknown> = {}) {
  const data = eventInput(overrides);
  return Event.create({ availableSeats: data.totalSeats, ...data });
}
