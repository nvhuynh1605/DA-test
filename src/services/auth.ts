/**
 * Auth service — lớp duy nhất frontend gọi để đăng nhập/đăng ký.
 *
 * Khi backend sẵn sàng:
 *   1. Đặt VITE_API_URL trong .env
 *   2. Kiểm tra lại các endpoint bên dưới cho khớp với backend
 * Component/form KHÔNG cần sửa gì.
 *
 * Endpoint dự kiến:
 *   POST /auth/login            body: LoginPayload     -> AuthResponse
 *   POST /auth/register         body: RegisterPayload  -> AuthResponse
 *   POST /auth/forgot-password  body: { email }        -> 204
 *   POST /newsletter            body: { email }        -> 204
 */
import { API_URL, apiRequest, delay } from '../lib/api';
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '../types';

function mockAuthResponse(user: Omit<User, 'id'>): AuthResponse {
  return {
    user: { id: crypto.randomUUID(), ...user },
    accessToken: `mock-token-${Date.now()}`,
  };
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (API_URL) {
      return apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    }
    // MOCK: chấp nhận mọi email/mật khẩu hợp lệ về format
    await delay(800);
    return mockAuthResponse({ fullName: payload.email.split('@')[0], email: payload.email });
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    if (API_URL) {
      return apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    }
    await delay(1000);
    return mockAuthResponse({ fullName: payload.fullName, email: payload.email, phone: payload.phone });
  },

  async forgotPassword(email: string): Promise<void> {
    if (API_URL) {
      await apiRequest<void>('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      return;
    }
    await delay(800);
  },
};

export const newsletterService = {
  async subscribe(email: string): Promise<void> {
    if (API_URL) {
      await apiRequest<void>('/newsletter', { method: 'POST', body: JSON.stringify({ email }) });
      return;
    }
    await delay(600);
  },
};
