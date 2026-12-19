import type { APIRequestContext } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_PASSWORD, API_URL } from './env';

/** Phiên đăng nhập như frontend lưu trong localStorage */
export type Session = { accessToken: string; user: { id: string; email: string; fullName: string; role: string } };

export type OrderSummary = { code: string; total: number; items: { id: string; variantName?: string | null }[] };

/** Địa chỉ giao hàng mẫu (TP. Hồ Chí Minh — phường Bến Thành) */
export const ADDRESS = {
  recipientName: 'Khách Kiểm Thử',
  phone: '0912345678',
  provinceCode: 79,
  wardCode: 26743,
  street: '12 Lê Lợi',
};

let counter = 0;
/** Email không trùng giữa các lần chạy (database dùng chung) */
export const uniqueEmail = (prefix = 'e2e') => `${prefix}-${Date.now()}-${++counter}@dat.vn`;

/**
 * Gọi API backend để dựng dữ liệu cho test (tạo khách, đặt / giao đơn...) — nhanh và ổn định hơn thao tác giao diện.
 * Phần cần kiểm tra thì test thao tác trên giao diện.
 */
export class Api {
  private adminSession?: Session;

  constructor(private readonly request: APIRequestContext) {}

  async call<T = unknown>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
    const res = await this.request.fetch(API_URL + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      data: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok()) throw new Error(`${method} ${path} → ${res.status()}: ${text}`);
    return (text ? JSON.parse(text) : null) as T;
  }

  get<T = unknown>(path: string, token?: string) {
    return this.call<T>('GET', path, undefined, token);
  }

  login(email: string, password: string) {
    return this.call<Session>('POST', '/auth/login', { email, password });
  }

  async admin() {
    this.adminSession ??= await this.login(ADMIN_EMAIL, ADMIN_PASSWORD);
    return this.adminSession;
  }

  async register(fullName = 'Khách Kiểm Thử', email = uniqueEmail()) {
    const session = await this.call<Session>('POST', '/auth/register', {
      fullName,
      email,
      phone: '0912345678',
      password: 'abc12345',
    });
    return { ...session, email, password: 'abc12345' };
  }

  async product(slug: string) {
    return this.get<{
      id: string;
      name: string;
      slug: string;
      price: number;
      stock: number;
      variants: { id: string; name: string; stock: number }[];
    }>(`/products/${slug}`);
  }

  /** Thêm vào giỏ rồi đặt hàng (mặc định COD, địa chỉ mẫu) */
  async placeOrder(
    session: Session,
    items: { slug: string; quantity?: number; variant?: string }[],
    options: { paymentMethod?: 'COD' | 'BANK_TRANSFER'; couponCode?: string; address?: Partial<typeof ADDRESS> } = {},
  ) {
    for (const item of items) {
      const product = await this.product(item.slug);
      const variantId = item.variant ? product.variants.find((v) => v.name === item.variant)?.id : undefined;
      if (item.variant && !variantId) throw new Error(`Không có phân loại ${item.variant} của ${item.slug}`);
      await this.call(
        'POST',
        '/cart/items',
        { productId: product.id, variantId, quantity: item.quantity ?? 1 },
        session.accessToken,
      );
    }
    return this.call<OrderSummary>(
      'POST',
      '/orders',
      {
        ...ADDRESS,
        ...options.address,
        paymentMethod: options.paymentMethod ?? 'COD',
        couponCode: options.couponCode ?? null,
      },
      session.accessToken,
    );
  }

  /** Quản trị chuyển đơn qua Đã xác nhận → Đang giao → Đã giao */
  async deliver(code: string) {
    const admin = await this.admin();
    for (const status of ['CONFIRMED', 'SHIPPING', 'DELIVERED']) {
      await this.call('PATCH', `/admin/orders/${code}/status`, { status }, admin.accessToken);
    }
  }

  cancel(session: Session, code: string) {
    return this.call('POST', `/orders/${code}/cancel`, undefined, session.accessToken);
  }
}
