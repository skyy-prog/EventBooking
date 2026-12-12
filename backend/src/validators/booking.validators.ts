import { z } from 'zod';

export const bookingSchema = z.object({
  tickets: z
    .number()
    .int('Tickets must be a whole number')
    .min(1, 'Book at least 1 ticket'),
});
