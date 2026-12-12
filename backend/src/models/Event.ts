import { model, Schema } from 'mongoose';
import { wholeNumber } from '../utils/validators';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

const eventSchema = new Schema(
  {
     
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    venue: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, enum: EVENT_CATEGORIES, required: true },
    startsAt: { type: Date, required: true },
    // Price in paise: 50000 means ₹500.
    ticketPrice: { type: Number, required: true, min: 0, validate: wholeNumber },
    totalSeats: { type: Number, required: true, min: 0, validate: wholeNumber },
    availableSeats: { type: Number, required: true, min: 0, validate: wholeNumber },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    imageUrl: { type: String, trim: true, default: '' },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

// For "upcoming events, soonest first", with and without a category filter.
eventSchema.index({ startsAt: 1 });
eventSchema.index({ category: 1, startsAt: 1 });

export const Event = model('Event', eventSchema);
