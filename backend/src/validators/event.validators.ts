import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/Event';

const isFuture = (date: Date) => date.getTime() > Date.now();

// Fields an admin can set, both when creating and when editing.
const eventFields = {
  eventCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,20}$/, 'Use 3 to 20 letters, numbers or hyphens'),
  name: z.string().trim().min(1, 'Name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z.iso
    .datetime({ offset: true, message: 'Enter a valid date and time' })
    .transform((value) => new Date(value))
    .refine(isFuture, 'The event must start in the future'),
  ticketPrice: z.number().int().min(0).max(100_000_000),
  description: z.string().trim().max(2000),
  imageUrl: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, message: 'Enter a web address starting with http' }),
  ]),
  isFeatured: z.boolean(),
};

export const createEventSchema = z.object({
  ...eventFields,
  totalSeats: z.number().int().min(1, 'Add at least 1 seat').max(100_000),
  description: eventFields.description.default(''),
  imageUrl: eventFields.imageUrl.default(''),
  isFeatured: eventFields.isFeatured.default(false),
});

// strictObject rejects unknown fields, so seat counts can't be edited here.
export const updateEventSchema = z.strictObject(eventFields).partial();

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1, 'Add at least 1 seat').max(100_000),
});

const isoDate = z.union([z.iso.date(), z.iso.datetime({ offset: true })], {
  message: 'Enter a valid date',
});

// Query strings are text, so numbers are converted with z.coerce.
export const eventQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  from: isoDate.transform((value) => new Date(value)).optional(),
  to: isoDate
    // A date without a time means "up to the end of that day" (UTC).
    .transform(
      (value) => new Date(value.length === 10 ? `${value}T23:59:59.999Z` : value),
    )
    .optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  featured: z.enum(['true', 'false']).optional(),
  when: z.enum(['upcoming', 'all']).default('upcoming'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type EventQuery = z.infer<typeof eventQuerySchema>;
