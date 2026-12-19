import { expect, test } from './support/fixtures';

test.describe('Ví voucher', () => {
  test('khách chưa đăng nhập bấm Lưu => sang đăng nhập', async ({ page }) => {
    await page.goto('/vouchers');
    await expect(page.getByText('DATVOUCHER30').first()).toBeVisible();
    await page.getByRole('button', { name: 'Lưu DATVOUCHER30' }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('lưu mã vào ví, chọn mã từ ví khi thanh toán', async ({ page, api, loginAs }) => {
    const user = await api.register('Khách Voucher');
    await loginAs(user);
    await page.goto('/vouchers');
    for (const code of ['DATVOUCHER30', 'DATNEW15']) {
      await page.getByRole('button', { name: `Lưu ${code}` }).click();
      await expect(page.getByRole('button', { name: `Đã lưu ${code}` })).toBeVisible();
    }
    await page.getByText('Ví của tôi (2)').click();
    await expect(page).toHaveURL(/tab=wallet/);
    await expect(page.locator('article')).toHaveCount(2);

    // Giỏ 189.000 => DATVOUCHER30 (đơn từ 300.000) bị khoá, DATNEW15 (đơn đầu) dùng được
    const mouse = await api.product('chuot-khong-day');
    await api.call('POST', '/cart/items', { productId: mouse.id, quantity: 1 }, user.accessToken);
    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Chọn từ ví voucher' }).click();
    const picker = page.locator('.ant-modal');
    await expect(picker.locator('article')).toHaveCount(2);
    await expect(picker.getByRole('button', { name: 'Dùng DATVOUCHER30' })).toBeDisabled();
    await picker.getByRole('button', { name: 'Dùng DATNEW15' }).click();
    await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);

    const quote = await api.call<{ discount: number }>(
      'POST',
      '/orders/quote',
      { couponCode: 'DATNEW15' },
      user.accessToken,
    );
    expect(quote.discount).toBeGreaterThan(0);
    await expect(page.getByText(new Intl.NumberFormat('vi-VN').format(quote.discount)).first()).toBeVisible();
  });
});
