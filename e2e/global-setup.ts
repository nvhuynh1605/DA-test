import { ADMIN_EMAIL, ADMIN_PASSWORD, API_URL } from './support/env';

/** Kiểm tra backend sẵn sàng + đăng nhập được admin trước khi chạy, để báo lỗi rõ ràng thay vì hàng loạt timeout */
export default async function globalSetup() {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    });
  } catch (error) {
    throw new Error(
      `Không kết nối được backend ở ${API_URL} — hãy chạy backend trước (xem SETUP.md → "Kiểm thử E2E"). ${String(error)}`,
    );
  }
  if (!res.ok) {
    throw new Error(
      `Đăng nhập admin ${ADMIN_EMAIL} thất bại (${res.status}) — kiểm tra E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD`,
    );
  }
}
