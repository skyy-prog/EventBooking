import 'dotenv/config';
import { z } from 'zod';

// Check environment variables once at startup, so a bad value fails immediately.
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z
    .string()
    .startsWith('mongodb')
    .default('mongodb://localhost:27017/event-booking?replicaSet=rs0'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(20),
  CLIENT_ORIGIN: z.url().default('http://localhost:5173'),
});

export const env = envSchema.parse(process.env);
