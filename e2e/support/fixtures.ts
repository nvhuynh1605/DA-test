import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { Api, type Session } from './api';

/** Lỗi console bỏ qua (không phải lỗi của ứng dụng) */
const IGNORED_CONSOLE = [/favicon/i, /Download the React DevTools/];

type Fixtures = {
  api: Api;
  /** Đăng nhập sẵn cho các lần mở trang sau (ghi phiên vào localStorage như ứng dụng) */
  loginAs: (session: Session) => Promise<void>;
  /** Lỗi console / lỗi JS chưa bắt trong lúc test — tự kiểm tra rỗng khi test kết thúc */
  consoleErrors: string[];
  /** Lỗi console test này CỐ Ý gây ra (vd: tải file hỏng => request 400) — thêm regex trước khi gây lỗi */
  allowedConsoleErrors: RegExp[];
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new Api(request));
  },
  loginAs: async ({ page }, use) => {
    await use(async (session) => {
      await page.addInitScript(
        ([token, user]) => {
          localStorage.setItem('dat.accessToken', token);
          localStorage.setItem('dat.user', user);
        },
        [session.accessToken, JSON.stringify(session.user)] as const,
      );
    });
  },
  allowedConsoleErrors: async ({}, use) => {
    await use([]);
  },
  consoleErrors: [
    async ({ page, allowedConsoleErrors }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() !== 'error' || IGNORED_CONSOLE.some((re) => re.test(msg.text()))) return;
        // "Failed to load resource" không ghi URL trong nội dung => thêm vào để biết request nào lỗi
        const { url } = msg.location();
        errors.push(url ? `${msg.text()} — ${url}` : msg.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await use(errors);
      const unexpected = errors.filter((e) => !allowedConsoleErrors.some((re) => re.test(e)));
      expect(unexpected, 'Không được có lỗi console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Chọn 1 lựa chọn của antd Select: bấm mở, (tuỳ chọn) gõ để lọc, rồi bấm lựa chọn có đúng chữ đó.
 * @param select ô nhập bên trong Select, vd page.getByRole('combobox', { name: 'Tỉnh/Thành phố' }) hoặc page.locator('#reason')
 */
export async function pickOption(page: Page, select: Locator, option: string, search?: string) {
  await select.click();
  if (search) await select.fill(search);
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: option }).first().click();
}

/** Định dạng tiền như giao diện: 1.234.000 */
export const money = (value: number) => new Intl.NumberFormat('vi-VN').format(value);
