import mongoose, { type ClientSession } from 'mongoose';
import { emitSeatEvent } from '../config/socket';
import { Booking } from '../models/Booking';
import { Event } from '../models/Event';
import { Seat } from '../models/Seat';
import { AppError } from '../utils/AppError';

// The seat update matched nothing. Find out why, to give a useful message.
async function explainFailedBooking(eventId: string, session: ClientSession) {
  const event = await Event.findById(eventId).session(session);

  if (!event) return new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.startsAt <= new Date()) {
    return new AppError(409, 'EVENT_STARTED', 'This event has already started');
  }
  return new AppError(
    409,
    'NOT_ENOUGH_SEATS',
    event.availableSeats === 0
      ? 'This event is sold out'
      : `Only ${event.availableSeats} seats are left`,
  );
}

export async function bookEvent(userId: string, eventId: string, tickets: number) {
  const bookedSeatIds: string[] = [];

  // Both writes below are saved together, or not at all.
  const booking = await mongoose.connection.transaction(async (session) => {
    // Checking and subtracting happen in ONE database operation. Two requests
    // can't both see the same free seats, so the event can't be oversold.
    const event = await Event.findOneAndUpdate(
      { _id: eventId, startsAt: { $gt: new Date() }, availableSeats: { $gte: tickets } },
      { $inc: { availableSeats: -tickets } },
      { session, returnDocument: 'after' },
    );
    if (!event) throw await explainFailedBooking(eventId, session);

    // If seat-level inventory exists for this event, also allocate specific seats cleanly.
    const availableSeats = await Seat.find({
      eventId: event._id,
      $or: [
        { status: 'available' },
        { status: 'held', holdExpiresAt: { $lte: new Date() } },
      ],
    })
      .sort({ rowIndex: 1, colIndex: 1 })
      .limit(tickets)
      .session(session);

    const seatSnapshots = availableSeats.map((s) => ({
      seatId: s._id,
      section: s.section,
      row: s.row,
      number: s.number,
      price: event.ticketPrice,
    }));

    // create() needs an array when a session is passed.
    const [created] = await Booking.create(
      [
        {
          user: userId,
          event: event._id,
          tickets,
          ticketPriceAtBooking: event.ticketPrice,
          totalPrice: event.ticketPrice * tickets,
          seats: seatSnapshots,
        },
      ],
      { session },
    );

    if (availableSeats.length > 0) {
      const ids = availableSeats.map((s) => s._id);
      await Seat.updateMany(
        { _id: { $in: ids } },
        {
          $set: {
            status: 'booked',
            heldBy: null,
            holdExpiresAt: null,
            bookedBy: userId,
            bookingId: created._id,
          },
        },
        { session },
      );
      bookedSeatIds.push(...ids.map((id) => String(id)));
    }

    return created;
  });

  if (bookedSeatIds.length > 0) {
    emitSeatEvent(eventId, 'seat:booked', {
      eventId,
      seatIds: bookedSeatIds,
      status: 'booked',
      bookedBy: userId,
      heldBy: null,
      holdExpiresAt: null,
    });
  }

  return booking;
}

/** Confirms held seats owned by the user into a booked Booking inside a MongoDB transaction. */
export async function confirmSeatBooking(
  userId: string,
  eventId: string,
  seatIds: string[],
) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();

  const booking = await mongoose.connection.transaction(async (session) => {
    const event = await Event.findById(eventId).session(session);
    if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    if (event.startsAt <= now) {
      throw new AppError(409, 'EVENT_STARTED', 'This event has already started');
    }

    // Verify all seats are still actively held by this user
    const heldSeats = await Seat.find({
      _id: { $in: seatIds },
      eventId,
      status: 'held',
      heldBy: userObjectId,
      holdExpiresAt: { $gt: now },
    }).session(session);

    if (heldSeats.length !== seatIds.length) {
      throw new AppError(
        409,
        'HOLD_EXPIRED',
        'One or more seat holds have expired or belong to another session',
      );
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        startsAt: { $gt: now },
        availableSeats: { $gte: seatIds.length },
      },
      { $inc: { availableSeats: -seatIds.length } },
      { session, returnDocument: 'after' },
    );
    if (!updatedEvent) {
      throw new AppError(409, 'NOT_ENOUGH_SEATS', 'Not enough seats remaining');
    }

    const totalPrice = heldSeats.reduce((sum, s) => sum + s.price, 0);
    const avgPrice = Math.round(totalPrice / heldSeats.length);

    const [created] = await Booking.create(
      [
        {
          user: userObjectId,
          event: event._id,
          tickets: heldSeats.length,
          ticketPriceAtBooking: avgPrice,
          totalPrice,
          seats: heldSeats.map((s) => ({
            seatId: s._id,
            section: s.section,
            row: s.row,
            number: s.number,
            price: s.price,
          })),
        },
      ],
      { session },
    );

    const seatUpdate = await Seat.updateMany(
      {
        _id: { $in: seatIds },
        eventId,
        status: 'held',
        heldBy: userObjectId,
        holdExpiresAt: { $gt: now },
      },
      {
        $set: {
          status: 'booked',
          heldBy: null,
          holdExpiresAt: null,
          bookedBy: userObjectId,
          bookingId: created._id,
        },
      },
      { session },
    );

    if (seatUpdate.modifiedCount !== seatIds.length) {
      throw new AppError(409, 'HOLD_EXPIRED', 'Your seat hold expired during checkout');
    }

    return created;
  });

  emitSeatEvent(eventId, 'seat:booked', {
    eventId,
    seatIds,
    status: 'booked',
    bookedBy: userId,
    heldBy: null,
    holdExpiresAt: null,
  });

  return booking.populate('event', 'name venue category startsAt imageUrl eventCode');
}

export function listMyBookings(userId: string) {
  return Booking.find({ user: userId })
    .sort({ createdAt: -1 })
    .populate('event', 'name venue category startsAt imageUrl eventCode');
}

export async function cancelBooking(userId: string, bookingId: string) {
  let releasedSeatIds: string[] = [];
  let eventIdStr = '';

  const cancelled = await mongoose.connection.transaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
    if (String(booking.user) !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
    }

    // Matches only while still confirmed, so seats can't be returned twice.
    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: bookingId, status: 'confirmed' },
      { status: 'cancelled', cancelledAt: new Date() },
      { session, returnDocument: 'after' },
    );
    if (!updatedBooking) {
      throw new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled');
    }

    const event = await Event.findOneAndUpdate(
      { _id: booking.event, startsAt: { $gt: new Date() } },
      { $inc: { availableSeats: booking.tickets } },
      { session },
    );
    // Throwing aborts the transaction, which also undoes the status change.
    if (!event) {
      throw new AppError(409, 'EVENT_STARTED', 'The event has already started');
    }

    eventIdStr = String(booking.event);
    const linkedSeats = await Seat.find({ bookingId: booking._id })
      .select('_id')
      .session(session);

    if (linkedSeats.length > 0) {
      releasedSeatIds = linkedSeats.map((s) => String(s._id));
      await Seat.updateMany(
        { bookingId: booking._id },
        {
          $set: {
            status: 'available',
            bookedBy: null,
            bookingId: null,
            heldBy: null,
            holdExpiresAt: null,
          },
        },
        { session },
      );
    }

    return updatedBooking;
  });

  if (releasedSeatIds.length > 0 && eventIdStr) {
    emitSeatEvent(eventIdStr, 'seat:released', {
      eventId: eventIdStr,
      seatIds: releasedSeatIds,
      status: 'available',
      heldBy: null,
      holdExpiresAt: null,
    });
  }

  return cancelled;
}
