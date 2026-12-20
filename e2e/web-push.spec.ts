import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

type PushConfig = { enabled: boolean; publicKey: string | null; subscriptions: number };

/**
 * Chrome của Playwright chạy như cửa sổ ẩn danh => không có Push API thật.
 * Giả lập PushManager: khoá p256dh là điểm P-256 thật (máy chủ kiểm tra), endpoint thuộc máy chủ push được phép.
 * Không bấm "Gửi thử" để tránh gửi ra dịch vụ push thật — phần gửi / mã hoá đã có test ở backend.
 */
async function fakePushManager(page: Page) {
  await page.addInitScript(() => {
    const STORE = 'e2e.pushSubscription';
    const toBase64Url = (bytes: Uint8Array) =>
      btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    const fromBase64Url = (value: string) =>
      Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

    type Stored = { endpoint: string; p256dh: string; auth: string; serverKey: string };
    const build = (stored: Stored) => ({
      endpoint: stored.endpoint,
      expirationTime: null,
      options: { userVisibleOnly: true, applicationServerKey: fromBase64Url(stored.serverKey).buffer },
      toJSON: () => ({
        endpoint: stored.endpoint,
        expirationTime: null,
        keys: { p256dh: stored.p256dh, auth: stored.auth },
      }),
      unsubscribe: async () => {
        localStorage.removeItem(STORE);
        return true;
      },
    });

    PushManager.prototype.getSubscription = async function () {
      const raw = localStorage.getItem(STORE);
      return raw ? (build(JSON.parse(raw) as Stored) as unknown as PushSubscription) : null;
    };
    PushManager.prototype.subscribe = async function (options?: PushSubscriptionOptionsInit) {
      const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
      const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
      const serverKey = new Uint8Array(options!.applicationServerKey as ArrayBuffer);
      const stored: Stored = {
        endpoint: `https://fcm.googleapis.com/fcm/send/e2e-${crypto.randomUUID()}`,
        p256dh: toBase64Url(publicKey),
        auth: toBase64Url(crypto.getRandomValues(new Uint8Array(16))),
        serverKey: toBase64Url(serverKey),
      };
      localStorage.setItem(STORE, JSON.stringify(stored));
      return build(stored) as unknown as PushSubscription;
    };
  });
}

test('thông báo đẩy: bật trên trình duyệt => máy chủ lưu, tải lại vẫn bật, tắt / đăng xuất => gỡ khỏi tài khoản', async ({
  page,
  context,
  api,
  loginAs,
}) => {
  const user = await api.register();
  const config = () => api.get<PushConfig>('/account/push', user.accessToken);
  expect(await config()).toMatchObject({ enabled: true, subscriptions: 0 });
  expect((await config()).publicKey).toMatch(/^[A-Za-z0-9_-]{87}$/);

  await context.grantPermissions(['notifications'], { origin: 'http://localhost:5173' });
  await fakePushManager(page);
  await loginAs(user);
  await page.goto('/notifications');

  const toggle = page.getByRole('switch', { name: 'Thông báo trên trình duyệt' });
  await expect(toggle).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Gửi thử' })).toHaveCount(0);

  // 1. Bật => service worker được đăng ký, máy chủ lưu 1 subscription
  await toggle.click();
  await expect(page.getByText('Đã bật thông báo trên trình duyệt này')).toBeVisible();
  await expect(toggle).toBeChecked();
  await expect(page.getByRole('button', { name: 'Gửi thử' })).toBeVisible();
  expect((await config()).subscriptions).toBe(1);
  const registered = await page.evaluate(
    async () => (await navigator.serviceWorker.getRegistration('/sw.js'))?.active?.scriptURL,
  );
  expect(registered).toMatch(/\/sw\.js$/);

  // 2. Tải lại => vẫn bật, đồng bộ lại không tạo bản trùng
  await page.reload();
  await expect(toggle).toBeChecked();
  expect((await config()).subscriptions).toBe(1);

  // 3. Tắt => máy chủ gỡ
  await toggle.click();
  await expect(page.getByText('Đã tắt thông báo trên trình duyệt này')).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await expect.poll(async () => (await config()).subscriptions).toBe(0);

  // 4. Bật lại rồi đăng xuất => trình duyệt được gỡ khỏi tài khoản
  await toggle.click();
  await expect(toggle).toBeChecked();
  expect((await config()).subscriptions).toBe(1);
  await page.getByRole('button', { name: user.user.fullName }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();
  await expect.poll(async () => (await config()).subscriptions).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem('e2e.pushSubscription'))).toBeNull();
});
