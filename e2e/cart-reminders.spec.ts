import { expect, test } from './support/fixtures';

type Settings = { enabled: boolean; delayHours: number; coupon: { id: string } | null };

test('nhắc giỏ hàng: quản trị chỉnh cài đặt + chạy ngay; khách tự tắt lời nhắc ở trang Thông báo', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const before = await api.get<Settings>('/admin/cart-reminders/settings', admin.accessToken);
  const restore = () =>
    api.call(
      'PUT',
      '/admin/cart-reminders/settings',
      { enabled: before.enabled, delayHours: before.delayHours, couponId: before.coupon?.id ?? null },
      admin.accessToken,
    );

  try {
    // 1. Quản trị: đổi thời gian chờ, lưu, tải lại vẫn giữ
    await loginAs(admin);
    await page.goto('/admin/cart-reminders');
    await expect(page.getByRole('heading', { name: 'Nhắc giỏ hàng', level: 1 })).toBeVisible();
    const delay = page.getByLabel('Nhắc sau');
    await expect(delay).toHaveValue(String(before.delayHours));
    await delay.fill('48');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText('Đã lưu cài đặt')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Nhắc sau')).toHaveValue('48');

    // Ngoài khoảng 1–72 giờ => báo lỗi ngay ở ô nhập (backend cũng chặn)
    await page.getByLabel('Nhắc sau').fill('100');
    await page.getByLabel('Nhắc sau').blur();
    await expect(page.getByLabel('Nhắc sau')).toHaveValue('72');

    // Chạy ngay + thẻ thống kê
    await page.getByRole('button', { name: 'Chạy ngay' }).click();
    await expect(page.getByText(/Đã gửi \d+ lời nhắc/)).toBeVisible();
    await expect(page.getByTestId('cart-reminder-sent')).toContainText(/\d/);
    await page.getByText('7 ngày', { exact: true }).click();
    await expect(page.getByTestId('cart-reminder-rate')).toContainText('%');
  } finally {
    await restore();
  }

  // 2. Khách: tắt lời nhắc, tải lại vẫn tắt
  const user = await api.register();
  await loginAs(user);
  await page.goto('/notifications');
  const toggle = page.getByRole('switch', { name: 'Nhắc khi tôi quên giỏ hàng' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(page.getByText('Đã tắt nhắc giỏ hàng')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Nhắc khi tôi quên giỏ hàng' })).not.toBeChecked();
  const me = await api.get<{ cartReminders: boolean }>('/auth/me', user.accessToken);
  expect(me.cartReminders).toBe(false);
});
