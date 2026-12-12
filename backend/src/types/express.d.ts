import type { AuthUser } from './auth';

// Tells TypeScript that our authenticate middleware adds req.user.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
