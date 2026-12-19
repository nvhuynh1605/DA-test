import { ADDRESS } from './support/api';
import { expect, pickOption, test } from './support/fixtures';

test.describe('Mua hàng', () => {
  test('khách: giỏ hàng → đăng nhập → thanh toán COD → quản trị xác nhận đơn', async ({ page, api, loginAs }) => {
    const user = await api.register('Khách Mua Hàng');

    // Chưa đăng nhập: thêm vào giỏ (giỏ lưu trên trình duyệt)
    await page.goto('/products/den-ban-led');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Đèn bàn LED');
    await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
    await page.goto('/cart');
    await expect(page.getByText('Đèn bàn LED chống cận cảm ứng').first()).toBeVisible();

    // Thanh toán => đăng nhập => quay lại trang thanh toán, giỏ được gộp lên tài khoản
    await page.getByRole('button', { name: 'Đăng nhập để thanh toán' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.locator('#email').fill(user.email);
    await page.locator('#password').fill(user.password);
    await page.locator('button[type=submit]').click();
    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByText('Đèn bàn LED chống cận cảm ứng').first()).toBeVisible();

    // Thiếu địa chỉ => báo lỗi
    await page.getByRole('button', { name: 'Đặt hàng' }).click();
    await expect(page.getByText('Vui lòng chọn tỉnh/thành phố')).toBeVisible();

    await page.locator('#recipientName').fill(ADDRESS.recipientName);
    await page.locator('#phone').fill(ADDRESS.phone);
    await pickOption(
      page,
      page.getByRole('combobox', { name: 'Tỉnh/Thành phố' }),
      'Thành phố Hồ Chí Minh',
      'Hồ Chí Minh',
    );
    await pickOption(page, page.getByRole('combobox', { name: 'Phường/Xã' }), 'Phường Bến Thành', 'Bến Thành');
    await page.locator('#street').fill(ADDRESS.street);
    await page.getByRole('button', { name: 'Đặt hàng' }).click();

    await expect(page).toHaveURL(/\/orders\/DAT/);
    await expect(page.getByText('Đặt hàng thành công')).toBeVisible();
    const code = page.url().split('/orders/')[1];
    await expect(page.getByText('Phường Bến Thành, Thành phố Hồ Chí Minh').first()).toBeVisible();

    await page.goto('/orders');
    await expect(page.getByText(code)).toBeVisible();

    // Quản trị: mở đơn từ link, chuyển sang "Đã xác nhận"
    await loginAs(await api.admin());
    await page.goto(`/admin/orders?code=${code}`);
    await page.getByRole('button', { name: 'Chuyển sang "Đã xác nhận"' }).click();
    await expect(page.getByRole('button', { name: 'Chuyển sang "Đang giao"' })).toBeVisible();
    const admin = await api.admin();
    const order = await api.get<{ status: string }>(`/admin/orders/${code}`, admin.accessToken);
    expect(order.status).toBe('CONFIRMED');
  });

  test('chưa đăng nhập không vào được trang quản trị', async ({ page, api, loginAs }) => {
    await loginAs(await api.register());
    await page.goto('/admin');
    await expect(page.getByText('Không có quyền truy cập')).toBeVisible();
  });
});
