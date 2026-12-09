import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { API_URL, SESSION_EXPIRED_EVENT } from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import { authService } from '../services/auth';
import type { LoginPayload, RegisterPayload, User } from '../types';
import { AuthContext, type AuthContextValue } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => authStorage.load()?.user ?? null);

  /** Xoá dữ liệu riêng của người dùng cũ (giỏ hàng, đơn hàng, quản trị) khỏi cache */
  const clearPrivateCache = useCallback(() => {
    queryClient.removeQueries({ queryKey: ['cart'] });
    queryClient.removeQueries({ queryKey: ['orders'] });
    queryClient.removeQueries({ queryKey: ['admin'] });
  }, [queryClient]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const session = await authService.login(payload);
      clearPrivateCache();
      authStorage.save(session, payload.remember);
      setUser(session.user);
      return session.user;
    },
    [clearPrivateCache],
  );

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

  const logout = useCallback(() => {
    authStorage.clear();
    setUser(null);
    clearPrivateCache();
  }, [clearPrivateCache]);

  const updateUser = useCallback((next: User) => {
    authStorage.updateUser(next);
    setUser(next);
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

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      updateUser,
    }),
    [user, login, register, logout, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
