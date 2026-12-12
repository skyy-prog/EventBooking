import mongoose from 'mongoose';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { Seat } from '../models/Seat';
import { AppError } from '../utils/AppError';
import { escapeRegex } from '../utils/escapeRegex';
import type {
  CreateEventInput,
  EventQuery,
  UpdateEventInput,
} from '../validators/event.validators';

const eventNotFound = () => new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

// Turns the unique-index error into a message the admin can act on.
function handleDuplicateCode(error: unknown): never {
  if ((error as { code?: number }).code === 11000) {
    throw new AppError(409, 'DUPLICATE_EVENT_CODE', 'That event code is already in use');
  }
  throw error;
}

function buildFilter(query: EventQuery) {
  const { q, category, from, to, minPrice, maxPrice, featured, when } = query;
  const filter: Record<string, unknown> = {};

  const startsAt: Record<string, Date> = {};
  if (when === 'upcoming') startsAt.$gt = new Date();
  if (from) startsAt.$gte = from;
  if (to) startsAt.$lte = to;
  if (Object.keys(startsAt).length) filter.startsAt = startsAt;

  const price: Record<string, number> = {};
  if (minPrice !== undefined) price.$gte = minPrice;
  if (maxPrice !== undefined) price.$lte = maxPrice;
  if (Object.keys(price).length) filter.ticketPrice = price;

  if (category) filter.category = category;
  if (featured) filter.isFeatured = featured === 'true';
  if (q) {
    const pattern = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: pattern }, { venue: pattern }];
  }
  return filter;
}

export async function listEvents(query: EventQuery) {
  const { page, limit } = query;
  const filter = buildFilter(query);

  const [events, total] = await Promise.all([
    Event.find(filter)
      // _id breaks ties, so pages never overlap.
      .sort({ startsAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  return { events, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getEvent(id: string) {
  const event = await Event.findById(id);
  if (!event) throw eventNotFound();
  return event;
}

export async function createEvent(input: CreateEventInput) {
  try {
    return await Event.create({ ...input, availableSeats: input.totalSeats });
  } catch (error) {
    handleDuplicateCode(error);
  }
}

export async function updateEvent(id: string, input: UpdateEventInput) {
  const event = await getEvent(id);

  // Moving a started event into the future would reopen booking and cancellation.
  if (input.startsAt && event.startsAt <= new Date()) {
    throw new AppError(409, 'EVENT_STARTED', 'A started event cannot be rescheduled');
  }

  event.set(input);
  try {
    // save() writes only the changed fields, so seat counts are left alone.
    return await event.save();
  } catch (error) {
    handleDuplicateCode(error);
  }
}

export async function deleteEvent(id: string) {
  // In a transaction, so a booking can't slip in between the check and the delete.
  await mongoose.connection.transaction(async (session) => {
    if (await Booking.exists({ event: id }).session(session)) {
      throw new AppError(
        409,
        'EVENT_HAS_BOOKINGS',
        'This event has bookings, so it cannot be deleted',
      );
    }
    const { deletedCount } = await Event.deleteOne({ _id: id }, { session });
    if (!deletedCount) throw eventNotFound();
    await Seat.deleteMany({ eventId: id }, { session });
  });
}

export async function addSeats(id: string, seats: number) {
  // $inc adds inside the database, so a booking made at the same moment isn't lost.
  const event = await Event.findOneAndUpdate(
    { _id: id, startsAt: { $gt: new Date() } },
    { $inc: { totalSeats: seats, availableSeats: seats } },
    { returnDocument: 'after' },
  );
  if (event) return event;

  await getEvent(id); // throws 404 if it doesn't exist
  throw new AppError(409, 'EVENT_STARTED', 'Seats cannot be added after an event starts');
}
