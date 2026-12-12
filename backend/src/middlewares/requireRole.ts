import type { RequestHandler } from 'express';
import type { UserRole } from '../types/auth';
import { AppError } from '../utils/AppError';

// "Are you allowed?" Must run after authenticate.
export function requireRole(role: UserRole): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to do this');
    }
    next();
  };
}
