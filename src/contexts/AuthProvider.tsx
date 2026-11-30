import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { authStorage } from '../lib/auth-storage';
import { authService } from '../services/auth';
import type { LoginPayload, RegisterPayload, User } from '../types';
import { AuthContext, type AuthContextValue } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => authStorage.load()?.user ?? null);

  const login = useCallback(async (payload: LoginPayload) => {
    const session = await authService.login(payload);
    authStorage.save(session, payload.remember);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const session = await authService.register(payload);
    authStorage.save(session, true);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    authStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
