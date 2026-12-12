import { createContext, useContext } from 'react';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  signIn: (session: { user: User; token: string }) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
