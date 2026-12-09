/**
 * HTTP client dùng chung cho mọi lời gọi API.
 *
 * - Đặt VITE_API_URL trong file .env (xem .env.example), vd: http://localhost:8080/api
 * - Khi CHƯA có VITE_API_URL: trang chủ, danh sách sản phẩm, đăng nhập... dùng dữ liệu giả (mock);
 *   các tính năng cần server (đơn hàng, quản trị) sẽ báo cần cấu hình backend.
 */
import { authStorage } from './auth-storage';

export const API_URL: string | undefined = import.meta.env.VITE_API_URL || undefined;

/** Phát ra khi token hết hạn / không hợp lệ => AuthProvider đăng xuất người dùng */
export const SESSION_EXPIRED_EVENT = 'dat:session-expired';

export class ApiError extends Error {
  status: number;
  /** Mã lỗi ổn định từ backend, vd: OUT_OF_STOCK, EMAIL_TAKEN */
  code?: string;
  /** Lỗi theo từng trường khi validate thất bại: { phone: "Số điện thoại không hợp lệ" } */
  fieldErrors?: Record<string, string>;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    const body = data as { code?: string; errors?: Record<string, string> } | null;
    this.code = body?.code;
    this.fieldErrors = body?.errors ?? undefined;
  }
}

type QueryValue = string | number | boolean | null | undefined;

/** { q: 'áo', page: 2, x: undefined } => "?q=%C3%A1o&page=2" (bỏ giá trị rỗng) */
export function toQueryString(params: Record<string, QueryValue>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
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
    // Đã gửi token mà vẫn 401 => token hết hạn/không hợp lệ
    if (response.status === 401 && token) {
      authStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const message = (data as { message?: string } | null)?.message ?? response.statusText;
    throw new ApiError(response.status, message, data);
  }
  return data as T;
}

/** Gọi API với body JSON */
export function apiSend<T>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown) {
  return apiRequest<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** Giả lập độ trễ mạng cho mock */
export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
