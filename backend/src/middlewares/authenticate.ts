import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError';
import { verifyToken } from '../utils/jwt';

// "Who are you?" Reads "Authorization: Bearer <token>" and sets req.user.
export const authenticate: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];

  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');
  }

  try {
    req.user = verifyToken(token);
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Your session is invalid or has expired');
  }

  next();
};

/** Attaches req.user when a valid Bearer token is provided, without rejecting guests. */
export const optionalAuthenticate: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme === 'Bearer' && token) {
    try {
      req.user = verifyToken(token);
    } catch {
      // Ignore invalid token on public read routes
    }
  }
  next();
};
