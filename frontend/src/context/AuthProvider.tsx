import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TOKEN_KEY } from '../services/api';
import type { User } from '../types';
import { AuthContext } from './auth';

const USER_KEY = 'user';

// The stored user only decides what the UI shows. The API checks every request itself.
function readUser(): User | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
      ? JSON.parse(localStorage.getItem(USER_KEY) ?? 'null')
      : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(readUser);

  const signIn = useCallback((session: { user: User; token: string }) => {
    localStorage.setItem(TOKEN_KEY, session.token);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    setUser(session.user);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('session-expired', signOut);
    return () => window.removeEventListener('session-expired', signOut);
  }, [signOut]);

  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
