import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { API_URL, SESSION_EXPIRED_EVENT } from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import { detachWebPush } from '../lib/web-push';
import { authService } from '../services/auth';
import type { AuthResponse, LoginPayload, Permission, RegisterPayload, TwoFactorChallenge, User } from '../types';
import { AuthContext, type AuthContextValue } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => authStorage.load()?.user ?? null);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<(TwoFactorChallenge & { remember: boolean }) | null>(
    null,
  );

  /** Xoá dữ liệu riêng của người dùng cũ (giỏ hàng, đơn hàng, quản trị) khỏi cache */
  const clearPrivateCache = useCallback(() => {
    queryClient.removeQueries({ queryKey: ['cart'] });
    queryClient.removeQueries({ queryKey: ['orders'] });
    queryClient.removeQueries({ queryKey: ['admin'] });
    queryClient.removeQueries({ queryKey: ['account'] });
    queryClient.removeQueries({ queryKey: ['wishlist'] });
    queryClient.removeQueries({ queryKey: ['notifications'] });
  }, [queryClient]);

  /** Lưu phiên đăng nhập mới; tài khoản bật 2FA => chờ mã (trả về null) */
  const startSession = useCallback(
    (session: AuthResponse, remember: boolean) => {
      if (session.twoFactor) {
        setTwoFactorChallenge({ ...session.twoFactor, remember });
        return null;
      }
      clearPrivateCache();
      authStorage.save(session, remember);
      setTwoFactorChallenge(null);
      setUser(session.user);
      return session.user;
    },
    [clearPrivateCache],
  );

  const login = useCallback(
    async (payload: LoginPayload) => startSession(await authService.login(payload), payload.remember),
    [startSession],
  );

  const completeTwoFactor = useCallback(
    async (code: string) => {
      if (!twoFactorChallenge) throw new Error('Không có phiên chờ xác thực 2 lớp');
      const session = await authService.loginTwoFactor(twoFactorChallenge.challengeToken, code);
      return startSession(session, twoFactorChallenge.remember)!;
    },
    [twoFactorChallenge, startSession],
  );

  const cancelTwoFactor = useCallback(() => setTwoFactorChallenge(null), []);

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const session = await authService.register(payload);
      clearPrivateCache();
      authStorage.save(session, true);
      setUser(session.user);
      return session.user;
    },
    [clearPrivateCache],
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => startSession(await authService.loginWithGoogle(credential, true), true),
    [startSession],
  );

  const logout = useCallback(() => {
    void detachWebPush(authStorage.getToken());
    authStorage.clear();
    setUser(null);
    clearPrivateCache();
  }, [clearPrivateCache]);

  const updateUser = useCallback((next: User) => {
    authStorage.updateUser(next);
    setUser(next);
  }, []);

  const replaceSession = useCallback((session: AuthResponse) => {
    authStorage.replace(session);
    setUser(session.user);
  }, []);

  // Token hết hạn (API trả 401) => đăng xuất và báo cho người dùng
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      clearPrivateCache();
      void message.warning(t('auth.sessionExpired'));
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [clearPrivateCache, message, t]);

  // Mở lại trang: lấy thông tin mới nhất (tên, quyền quản trị...) từ server
  const userId = user?.id;
  useEffect(() => {
    if (!API_URL || !userId) return;
    authService
      .me()
      .then((fresh) => {
        authStorage.updateUser(fresh);
        setUser(fresh);
      })
      .catch(() => {
        // 401 đã được xử lý qua SESSION_EXPIRED_EVENT; lỗi mạng => giữ thông tin cũ
      });
  }, [userId]);

  const can = useCallback(
    (permission: Permission) => user?.role === 'ADMIN' || (user?.permissions ?? []).includes(permission),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === 'ADMIN',
      isStaff: user?.role === 'ADMIN' || user?.role === 'STAFF',
      can,
      login,
      register,
      loginWithGoogle,
      twoFactorChallenge,
      completeTwoFactor,
      cancelTwoFactor,
      logout,
      updateUser,
      replaceSession,
    }),
    [
      user,
      can,
      login,
      register,
      loginWithGoogle,
      twoFactorChallenge,
      completeTwoFactor,
      cancelTwoFactor,
      logout,
      updateUser,
      replaceSession,
    ],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
