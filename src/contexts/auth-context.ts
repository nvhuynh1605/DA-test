import { createContext, useContext } from 'react';
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '../types';

export type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  /** Đăng nhập bằng ID token Google (luôn ghi nhớ đăng nhập) */
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: () => void;
  /** Cập nhật thông tin hiển thị sau khi sửa hồ sơ */
  updateUser: (user: User) => void;
  /** Dùng token mới do server cấp (sau khi đổi mật khẩu / đăng xuất thiết bị khác) */
  replaceSession: (session: AuthResponse) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth phải được dùng bên trong <AuthProvider>');
  return context;
}
