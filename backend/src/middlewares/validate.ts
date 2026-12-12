import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

// Replaces req.body with the checked and cleaned data. Unknown fields are dropped.
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
