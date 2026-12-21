import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';
import { totp } from './support/totp';

async function signOut(page: Page) {
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

async function submitPassword(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Xác thực 2 lớp' })).toBeVisible();
}

test('xác thực 2 lớp: bật bằng mã QR, đăng nhập cần mã / mã khôi phục, quản trị tắt giúp khi mất máy', async ({
  page,
  api,
  loginAs,
  allowedConsoleErrors,
}) => {
  // Cố ý nhập sai mã => API trả 400
  allowedConsoleErrors.push(/status of 400.*\/auth\/login\/2fa/);
  const user = await api.register();
  // Đăng nhập qua form (loginAs gắn token vào mọi lần tải trang => không đăng xuất được giữa chừng)
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Mật khẩu').fill(user.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText('Đăng nhập thành công!')).toBeVisible();

  // 1. Bật: lấy khoá từ hộp thoại, nhập mã 6 số => nhận 8 mã khôi phục
  await page.goto('/account');
  const section = page.getByRole('region', { name: /Xác thực 2 lớp/ });
  await expect(section.getByText('Chưa bật')).toBeVisible();
  await section.getByRole('button', { name: 'Bật xác thực 2 lớp' }).click();
  const setup = page.getByRole('dialog', { name: 'Bật xác thực 2 lớp' });
  await expect(setup.locator('canvas, svg').first()).toBeVisible(); // mã QR
  const secret = ((await setup.getByTestId('totp-secret').textContent()) ?? '').replace(/[^A-Z2-7]/g, '');
  expect(secret).toHaveLength(32);
  await setup.getByLabel('Mã xác thực').fill(totp(secret));
  await setup.getByRole('button', { name: 'Xác nhận và bật' }).click();

  const codesDialog = page.getByRole('dialog', { name: 'Mã khôi phục' });
  const codeItems = codesDialog.getByTestId('recovery-codes').getByRole('listitem');
  await expect(codeItems).toHaveCount(8);
  const recovery = (await codeItems.allTextContents()).map((c) => c.trim());
  await codesDialog.getByRole('button', { name: 'Tôi đã lưu mã' }).click();
  await expect(section.getByText('Đang bật')).toBeVisible();
  await expect(section.getByText('Còn 8 mã khôi phục chưa dùng')).toBeVisible();

  // 2. Đăng nhập lại: mật khẩu đúng => phải nhập mã; mã sai báo lỗi, mã đúng vào được
  await signOut(page);
  await submitPassword(page, user.email, user.password);
  await page.getByLabel('Mã xác thực 6 số').fill('000000');
  await expect(page.getByText('Mã xác thực không đúng hoặc đã được dùng')).toBeVisible();
  await page.getByLabel('Mã xác thực 6 số').fill(totp(secret, 1));
  await expect(page.getByText('Đăng nhập thành công!')).toBeVisible();
  await expect(page).not.toHaveURL(/\/login/);

  // 3. Mất điện thoại: dùng mã khôi phục (mỗi mã 1 lần)
  await signOut(page);
  await submitPassword(page, user.email, user.password);
  await page.getByRole('button', { name: 'Dùng mã khôi phục' }).click();
  await page.getByLabel('Mã khôi phục').fill(recovery[0]);
  await page.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByText('Đăng nhập thành công!')).toBeVisible();
  await page.goto('/account');
  await expect(page.getByText('Còn 7 mã khôi phục chưa dùng')).toBeVisible();

  // 4. Quản trị: thấy nhắc bật 2FA; tắt 2FA giúp người dùng => đăng nhập lại chỉ cần mật khẩu
  await signOut(page);
  await loginAs(await api.admin());
  await page.goto('/admin/users');
  await expect(page.getByText('Hãy bật xác thực 2 lớp cho tài khoản quản trị')).toBeVisible();
  await page.getByPlaceholder('Tên, email, số điện thoại').fill(user.email);
  await page.getByPlaceholder('Tên, email, số điện thoại').press('Enter');
  const row = page.getByRole('row', { name: new RegExp(user.email) });
  await expect(row.getByText('2FA', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Tắt 2FA' }).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByText(/Đã tắt xác thực 2 lớp của/)).toBeVisible();
  await expect(row.getByText('2FA', { exact: true })).toHaveCount(0);

  const session = await api.login(user.email, user.password);
  expect(session.accessToken).toBeTruthy();
});
