import type { USER_ROLES } from '../models/User';

export type UserRole = (typeof USER_ROLES)[number];

// Who is making the request, as read from their token.
export interface AuthUser {
  id: string;
  role: UserRole;
}
