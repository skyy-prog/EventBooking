import { model, Schema } from 'mongoose';
import { wholeNumber } from '../utils/validators';

export const SEAT_SECTIONS = ['Front Row', 'Premium', 'Standard', 'Balcony'] as const;
export type SeatSection = (typeof SEAT_SECTIONS)[number];

export const SEAT_STATUSES = ['available', 'held', 'booked'] as const;
export type SeatStatus = (typeof SEAT_STATUSES)[number];

const seatSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    section: { type: String, enum: SEAT_SECTIONS, required: true },
    row: { type: String, required: true, trim: true },
    number: { type: Number, required: true, min: 1, validate: wholeNumber },
    price: { type: Number, required: true, min: 0, validate: wholeNumber },
    status: {
      type: String,
      enum: SEAT_STATUSES,
      required: true,
      default: 'available',
    },
    heldBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    holdExpiresAt: { type: Date, default: null },
    bookedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    rowIndex: { type: Number, required: true, min: 0, validate: wholeNumber },
    colIndex: { type: Number, required: true, min: 0, validate: wholeNumber },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    z: { type: Number, required: true },
    rotationY: { type: Number, required: true },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

// Unique compound index preventing duplicate seat coordinates per event.
seatSchema.index({ eventId: 1, section: 1, row: 1, number: 1 }, { unique: true });
seatSchema.index({ eventId: 1, status: 1, holdExpiresAt: 1 });
seatSchema.index({ bookingId: 1 });

export const Seat = model('Seat', seatSchema);
