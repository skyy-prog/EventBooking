import { z } from 'zod';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid ID format');

export const seatSelectionSchema = z
  .object({
    seatId: objectId.optional(),
    seatIds: z.array(objectId).min(1).max(6).optional(),
  })
  .refine((data) => data.seatId || (data.seatIds && data.seatIds.length > 0), {
    message: 'Select at least 1 seat',
  })
  .transform((data) => {
    const list = data.seatIds ?? (data.seatId ? [data.seatId] : []);
    return { seatIds: Array.from(new Set(list)) };
  });

export const createSeatBookingSchema = z.object({
  eventId: objectId,
  seatIds: z
    .array(objectId)
    .min(1, 'Select at least 1 seat')
    .max(6, 'You can book at most 6 seats at once')
    .transform((ids) => Array.from(new Set(ids))),
});
