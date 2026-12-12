import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthUser } from '../types/auth';

export function signToken({ id, role }: AuthUser) {
  return jwt.sign({ role }, env.JWT_SECRET, { subject: id, expiresIn: '1d' });
}

// Throws if the token was changed, has expired, or was signed with another secret.
export function verifyToken(token: string): AuthUser {
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  const { sub, role } = payload as { sub: string; role: AuthUser['role'] };
  return { id: sub, role };
}
