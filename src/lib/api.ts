/**
 * HTTP client dùng chung cho mọi lời gọi API.
 *
 * - Đặt VITE_API_URL trong file .env (xem .env.example) khi đã có backend.
 * - Khi CHƯA có VITE_API_URL, các service trong src/services/ sẽ dùng dữ liệu giả (mock).
 */
import { authStorage } from './auth-storage';

export const API_URL: string | undefined = import.meta.env.VITE_API_URL || undefined;

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error('VITE_API_URL chưa được cấu hình');

  const token = authStorage.getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const message = (data as { message?: string } | null)?.message ?? response.statusText;
    throw new ApiError(response.status, message, data);
  }
  return data as T;
}

/** Giả lập độ trễ mạng cho mock */
export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
