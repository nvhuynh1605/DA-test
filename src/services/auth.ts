/**
 * Auth service — lớp duy nhất frontend gọi để đăng nhập/đăng ký.
 * Chưa có VITE_API_URL => dùng mock (chấp nhận mọi tài khoản hợp lệ về format).
 *
 *   POST /auth/login            body: LoginPayload     -> AuthResponse
 *   POST /auth/register         body: RegisterPayload  -> AuthResponse
 *   POST /auth/google           body: { credential, remember } -> AuthResponse
 *   GET  /auth/me                                      -> User
 *   POST /auth/forgot-password  body: { email }        -> 204
 *   POST /auth/reset-password   body: { token, newPassword } -> 204
 *   POST /newsletter            body: { email }        -> 204
 */
import { API_URL, apiRequest, apiSend, delay } from '../lib/api';
import type { AuthResponse, LoginPayload, ReferralInvite, RegisterPayload, User } from '../types';

function mockAuthResponse(user: Omit<User, 'id'>): AuthResponse {
  return {
    user: { id: crypto.randomUUID(), role: 'USER', ...user },
    accessToken: `mock-token-${Date.now()}`,
  };
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (API_URL) return apiSend<AuthResponse>('POST', '/auth/login', payload);
    await delay(800);
    return mockAuthResponse({ fullName: payload.email.split('@')[0], email: payload.email });
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    if (API_URL) return apiSend<AuthResponse>('POST', '/auth/register', payload);
    await delay(1000);
    return mockAuthResponse({ fullName: payload.fullName, email: payload.email, phone: payload.phone });
  },

  /** Kiểm tra mã giới thiệu (trang đăng ký) — mã sai => 404 */
  referralInvite(code: string): Promise<ReferralInvite> {
    return apiRequest<ReferralInvite>(`/referrals/${encodeURIComponent(code)}`);
  },

  /** Bước 2 khi tài khoản bật xác thực 2 lớp: mã 6 số hoặc mã khôi phục */
  loginTwoFactor(challengeToken: string, code: string): Promise<AuthResponse> {
    return apiSend<AuthResponse>('POST', '/auth/login/2fa', { challengeToken, code });
  },

  /** Đăng nhập bằng ID token Google (cần backend) */
  loginWithGoogle(credential: string, remember: boolean): Promise<AuthResponse> {
    return apiSend<AuthResponse>('POST', '/auth/google', { credential, remember });
  },

  /** Thông tin mới nhất của người dùng (tên, quyền...). Chỉ dùng khi có backend. */
  me(): Promise<User> {
    return apiRequest<User>('/auth/me');
  },

  async forgotPassword(email: string): Promise<void> {
    if (API_URL) {
      await apiSend('POST', '/auth/forgot-password', { email });
      return;
    }
    await delay(800);
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    if (API_URL) {
      await apiSend('POST', '/auth/reset-password', { token, newPassword });
      return;
    }
    await delay(800);
  },
};

export const newsletterService = {
  async subscribe(email: string): Promise<void> {
    if (API_URL) {
      await apiSend('POST', '/newsletter', { email });
      return;
    }
    await delay(600);
  },
};
