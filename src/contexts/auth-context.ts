import { createContext, useContext } from 'react';
import type { AuthResponse, LoginPayload, Permission, RegisterPayload, TwoFactorChallenge, User } from '../types';

export type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  /** Quản trị viên (toàn quyền, kể cả quản lý người dùng / vai trò / nhật ký) */
  isAdmin: boolean;
  /** Vào được trang quản trị: ADMIN hoặc nhân viên (STAFF) */
  isStaff: boolean;
  /** Có quyền này không (ADMIN: luôn có) — chỉ để ẩn/hiện giao diện, backend luôn kiểm tra lại */
  can: (permission: Permission) => boolean;
  /** null: tài khoản bật xác thực 2 lớp => chờ nhập mã (twoFactorChallenge) */
  login: (payload: LoginPayload) => Promise<User | null>;
  register: (payload: RegisterPayload) => Promise<User>;
  /** Đăng nhập bằng ID token Google (luôn ghi nhớ đăng nhập) */
  loginWithGoogle: (credential: string) => Promise<User | null>;
  /** Đang chờ mã xác thực 2 lớp sau khi mật khẩu / Google đúng */
  twoFactorChallenge: (TwoFactorChallenge & { remember: boolean }) | null;
  completeTwoFactor: (code: string) => Promise<User>;
  cancelTwoFactor: () => void;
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
