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

type QueryScalar = string | number | boolean | null | undefined;
type QueryValue = QueryScalar | readonly QueryScalar[];

/**
 * { q: 'áo', page: 2, x: undefined, option: ['a', 'b'] } => "?q=%C3%A1o&page=2&option=a&option=b"
 * (bỏ giá trị rỗng; mảng => lặp lại tham số)
 */
export function toQueryString(params: Record<string, QueryValue>) {
  const search = new URLSearchParams();
  const filled = (v: QueryScalar): v is string | number | boolean => v !== undefined && v !== null && v !== '';
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.filter(filled).forEach((v) => search.append(key, String(v)));
    else if (filled(value as QueryScalar)) search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error('VITE_API_URL chưa được cấu hình');

  const token = authStorage.getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  // FormData: để trình duyệt tự đặt Content-Type (multipart kèm boundary)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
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

/** Tải 1 file lên (multipart/form-data, trường "file"). Trình duyệt tự đặt Content-Type kèm boundary. */
export function apiUpload<T>(path: string, file: File) {
  const body = new FormData();
  body.append('file', file);
  return apiRequest<T>(path, { method: 'POST', body });
}

/**
 * Tải file từ API (vd: Excel) kèm token đăng nhập, rồi lưu về máy với tên file do server đặt
 * (Content-Disposition). Lỗi => ApiError như các lời gọi khác.
 */
export async function apiDownload(path: string, fallbackName: string) {
  if (!API_URL) throw new Error('VITE_API_URL chưa được cấu hình');
  const token = authStorage.getToken();
  const response = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    if (response.status === 401 && token) {
      authStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(response.status, (data as { message?: string } | null)?.message ?? response.statusText, data);
  }
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Đường dẫn ảnh đã tải lên máy chủ ("/uploads/...") => địa chỉ đầy đủ trên backend.
 * Link ngoài (https://...) giữ nguyên.
 */
export function mediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/uploads/') && API_URL) return new URL(url, API_URL).toString();
  return url;
}

/** Giả lập độ trễ mạng cho mock */
export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
