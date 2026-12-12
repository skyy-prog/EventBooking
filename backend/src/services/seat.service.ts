import mongoose from 'mongoose';
import { emitSeatEvent } from '../config/socket';
import { Event } from '../models/Event';
import { Seat } from '../models/Seat';
import { AppError } from '../utils/AppError';
import { buildVenueLayout } from '../utils/seatLayout';

export const HOLD_DURATION_MS = 5 * 60 * 1000;
export const MAX_HOLD_SEATS = 6;

/** Releases expired seat holds (optionally scoped to one event) and emits Socket.IO updates. */
export async function releaseExpiredHolds(eventId?: string) {
  const now = new Date();
  const filter: Record<string, unknown> = {
    status: 'held',
    holdExpiresAt: { $lte: now },
  };
  if (eventId) filter.eventId = eventId;

  const expired = await Seat.find(filter).select('_id eventId').lean();
  if (!expired.length) return 0;

  const ids = expired.map((s) => s._id);
  const res = await Seat.updateMany(
    { _id: { $in: ids }, status: 'held', holdExpiresAt: { $lte: now } },
    { $set: { status: 'available', heldBy: null, holdExpiresAt: null } },
  );

  if (res.modifiedCount > 0) {
    const byEvent = new Map<string, string[]>();
    for (const s of expired) {
      const key = String(s.eventId);
      const arr = byEvent.get(key) ?? [];
      arr.push(String(s._id));
      byEvent.set(key, arr);
    }
    for (const [evId, seatIds] of byEvent) {
      emitSeatEvent(evId, 'seat:released', {
        eventId: evId,
        seatIds,
        status: 'available',
        heldBy: null,
        holdExpiresAt: null,
      });
    }
  }

  return res.modifiedCount;
}

/** Lazily generates procedural seats for an event if none exist yet. */
export async function ensureSeatsForEvent(event: {
  _id: mongoose.Types.ObjectId | string;
  totalSeats: number;
  availableSeats: number;
  ticketPrice: number;
}) {
  const existingCount = await Seat.countDocuments({ eventId: event._id });
  const { layout, seats } = buildVenueLayout(event.totalSeats, event.ticketPrice);
  if (existingCount > 0) return layout;

  const preBookedCount = Math.max(0, seats.length - event.availableSeats);
  const docs = seats.map((seat, idx) => ({
    eventId: event._id,
    section: seat.section,
    row: seat.row,
    number: seat.number,
    price: seat.price,
    rowIndex: seat.rowIndex,
    colIndex: seat.colIndex,
    x: seat.x,
    y: seat.y,
    z: seat.z,
    rotationY: seat.rotationY,
    status: idx >= seats.length - preBookedCount ? ('booked' as const) : ('available' as const),
  }));

  try {
    await Seat.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key races when two concurrent requests initialize seats at once.
    if ((err as { code?: number }).code !== 11000) throw err;
  }

  return layout;
}

export async function getEventSeats(eventId: string, currentUserId?: string) {
  const event = await Event.findById(eventId).lean();
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

  await releaseExpiredHolds(eventId);
  const layout = await ensureSeatsForEvent(event);

  const seats = await Seat.find({ eventId })
    .sort({ rowIndex: 1, colIndex: 1 })
    .select(
      '_id section row number price status heldBy holdExpiresAt rowIndex colIndex x y z rotationY',
    )
    .lean();

  const serializedSeats = seats.map((s) => ({
    _id: String(s._id),
    section: s.section,
    row: s.row,
    number: s.number,
    price: s.price,
    status: s.status,
    heldBy: s.heldBy ? String(s.heldBy) : null,
    isMine: Boolean(currentUserId && s.heldBy && String(s.heldBy) === currentUserId),
    holdExpiresAt: s.holdExpiresAt ? s.holdExpiresAt.toISOString() : null,
    rowIndex: s.rowIndex,
    colIndex: s.colIndex,
    x: s.x,
    y: s.y,
    z: s.z,
    rotationY: s.rotationY,
  }));

  return { event, layout, seats: serializedSeats };
}

export async function holdSeats(userId: string, eventId: string, seatIds: string[]) {
  const event = await Event.findById(eventId);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.startsAt <= new Date()) {
    throw new AppError(409, 'EVENT_STARTED', 'This event has already started');
  }

  await ensureSeatsForEvent(event);
  await releaseExpiredHolds(eventId);

  const now = new Date();
  const holdExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

  // Enforce max 6 held seats per user per event
  const otherHeldCount = await Seat.countDocuments({
    eventId,
    status: 'held',
    heldBy: userId,
    holdExpiresAt: { $gt: now },
    _id: { $nin: seatIds },
  });
  if (otherHeldCount + seatIds.length > MAX_HOLD_SEATS) {
    throw new AppError(
      409,
      'MAX_SEATS_EXCEEDED',
      `You can hold at most ${MAX_HOLD_SEATS} seats at a time`,
    );
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const preExistingMine = new Set(
    (
      await Seat.find({
        _id: { $in: seatIds },
        eventId,
        status: 'held',
        heldBy: userObjectId,
        holdExpiresAt: { $gt: now },
      })
        .select('_id')
        .lean()
    ).map((s) => String(s._id)),
  );

  const newlyAcquired: string[] = [];
  const heldSeats = [];

  for (const seatId of seatIds) {
    const updated = await Seat.findOneAndUpdate(
      {
        _id: seatId,
        eventId,
        $or: [
          { status: 'available' },
          { status: 'held', holdExpiresAt: { $lte: now } },
          { status: 'held', heldBy: userObjectId },
        ],
      },
      {
        $set: {
          status: 'held',
          heldBy: userObjectId,
          holdExpiresAt,
        },
      },
      { returnDocument: 'after' },
    ).lean();

    if (!updated) {
      // Roll back only the seats newly claimed in this batch
      if (newlyAcquired.length > 0) {
        await Seat.updateMany(
          { _id: { $in: newlyAcquired }, heldBy: userObjectId, status: 'held' },
          { $set: { status: 'available', heldBy: null, holdExpiresAt: null } },
        );
      }
      throw new AppError(
        409,
        'SEAT_UNAVAILABLE',
        'That seat was just taken or is held by another customer',
      );
    }

    if (!preExistingMine.has(seatId)) {
      newlyAcquired.push(seatId);
    }
    heldSeats.push(updated);
  }

  emitSeatEvent(eventId, 'seat:held', {
    eventId,
    seatIds: heldSeats.map((s) => String(s._id)),
    status: 'held',
    heldBy: userId,
    holdExpiresAt: holdExpiresAt.toISOString(),
  });

  return {
    holdExpiresAt: holdExpiresAt.toISOString(),
    seats: heldSeats.map((s) => ({
      _id: String(s._id),
      section: s.section,
      row: s.row,
      number: s.number,
      price: s.price,
      status: s.status,
      heldBy: userId,
      isMine: true,
      holdExpiresAt: holdExpiresAt.toISOString(),
    })),
  };
}

export async function releaseSeats(userId: string, eventId: string, seatIds: string[]) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const owned = await Seat.find({
    _id: { $in: seatIds },
    eventId,
    status: 'held',
    heldBy: userObjectId,
  })
    .select('_id')
    .lean();

  if (!owned.length) return { releasedIds: [] as string[] };

  const ownedIds = owned.map((s) => s._id);
  await Seat.updateMany(
    { _id: { $in: ownedIds }, status: 'held', heldBy: userObjectId },
    { $set: { status: 'available', heldBy: null, holdExpiresAt: null } },
  );

  const releasedIds = ownedIds.map((id) => String(id));
  emitSeatEvent(eventId, 'seat:released', {
    eventId,
    seatIds: releasedIds,
    status: 'available',
    heldBy: null,
    holdExpiresAt: null,
  });

  return { releasedIds };
}
