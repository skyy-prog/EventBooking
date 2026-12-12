import type { RequestParamHandler } from 'express';
import { AppError } from '../utils/AppError';

// A malformed id can't match anything, so answer 404 instead of crashing the query.
export const requireObjectId: RequestParamHandler = (_req, _res, next, value) => {
  if (!/^[a-f0-9]{24}$/i.test(value)) {
    throw new AppError(404, 'NOT_FOUND', 'Not found');
  }
  next();
};
