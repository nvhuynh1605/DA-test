/**
 * Lưu phiên đăng nhập phía client.
 * - "Ghi nhớ đăng nhập" => localStorage (giữ sau khi đóng trình duyệt)
 * - Không ghi nhớ       => sessionStorage (mất khi đóng tab)
 *
 * GỢI Ý BẢO MẬT: về lâu dài nên chuyển sang cookie httpOnly + refresh token
 * thay vì để JS đọc được token. Khi đó chỉ cần lưu `user` ở đây.
 */
import type { AuthResponse, User } from '../types';

const TOKEN_KEY = 'dat.accessToken';
const USER_KEY = 'dat.user';

function read(storage: Storage): AuthResponse | null {
  const token = storage.getItem(TOKEN_KEY);
  const rawUser = storage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return { accessToken: token, user: JSON.parse(rawUser) as User };
  } catch {
    return null;
  }
}

export const authStorage = {
  load(): AuthResponse | null {
    return read(localStorage) ?? read(sessionStorage);
  },

  save(session: AuthResponse, remember: boolean) {
    this.clear();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, session.accessToken);
    storage.setItem(USER_KEY, JSON.stringify(session.user));
  },

  /** Thay token mới (sau khi đổi mật khẩu...), giữ nguyên lựa chọn "ghi nhớ đăng nhập" */
  replace(session: AuthResponse) {
    this.save(session, localStorage.getItem(TOKEN_KEY) !== null);
  },

  /** Cập nhật thông tin người dùng, giữ nguyên nơi lưu (local/session) */
  updateUser(user: User) {
    const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
    if (storage.getItem(TOKEN_KEY)) storage.setItem(USER_KEY, JSON.stringify(user));
  },

  clear() {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
    }
  },

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  },
};
