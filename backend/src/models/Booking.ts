import { model, Schema } from 'mongoose';
import { wholeNumber } from '../utils/validators';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;

const bookedSeatSchema = new Schema(
  {
    seatId: { type: Schema.Types.ObjectId, ref: 'Seat', required: true },
    section: { type: String, required: true },
    row: { type: String, required: true },
    number: { type: Number, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const bookingSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1, validate: wholeNumber },
    // Copied from the event, so later price changes don't rewrite history.
    ticketPriceAtBooking: { type: Number, required: true, min: 0, validate: wholeNumber },
    totalPrice: { type: Number, required: true, min: 0, validate: wholeNumber },
    seats: { type: [bookedSeatSchema], default: [] },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      default: 'confirmed',
    },
    cancelledAt: { type: Date },
  },
  // createdAt is the booking date and time.
  { timestamps: true, toJSON: { versionKey: false } },
);

// "My bookings, newest first".
bookingSchema.index({ user: 1, createdAt: -1 });
// "Does this event have any bookings?" (checked before deleting an event).
bookingSchema.index({ event: 1 });

export const Booking = model('Booking', bookingSchema);
