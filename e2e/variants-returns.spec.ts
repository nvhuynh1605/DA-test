import { expect, pickOption, test } from './support/fixtures';

const SHOE = 'giay-the-thao-runner';

test.describe('Biến thể sản phẩm & đổi trả', () => {
  test('chọn phân loại: giá, tồn kho theo phân loại, giỏ hàng lưu phân loại', async ({ page, api }) => {
    const shoe = await api.product(SHOE);
    const black42 = shoe.variants.find((v) => v.name === 'Đen / 42')!;

    await page.goto(`/products/${SHOE}`);
    await expect(page.getByText(/699\.000\s*₫?\s*–\s*749\.000/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
    await expect(page.getByText('Vui lòng chọn Màu sắc, Kích cỡ')).toBeVisible();

    await page.locator('fieldset').getByRole('button', { name: 'Đen', exact: true }).click();
    await page.locator('fieldset').getByRole('button', { name: '42', exact: true }).click();
    await expect(page.locator('.bg-brand-50 p').first()).toContainText('749.000');
    await expect(page.getByText(`Còn ${black42.stock} sản phẩm`)).toBeVisible();

    await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
    await expect(page.getByText('(Đen / 42)')).toBeVisible();
    await page.goto('/cart');
    await expect(page.getByText('Phân loại: Đen / 42')).toBeVisible();
  });

  test('khách gửi yêu cầu hoàn tiền, quản trị duyệt → nhận hàng → hoàn tất', async ({ page, api, loginAs }) => {
    const user = await api.register('Khách Đổi Trả');
    const order = await api.placeOrder(user, [{ slug: SHOE, variant: 'Trắng / 40' }]);
    await api.deliver(order.code);

    await loginAs(user);
    await page.goto(`/orders/${order.code}`);
    await expect(page.getByText('Phân loại: Trắng / 40')).toBeVisible();
    await page.getByRole('button', { name: 'Yêu cầu đổi trả' }).click();
    const modal = page.locator('.ant-modal');
    await expect(modal.getByText('Số tiền hoàn dự kiến tối đa')).toBeVisible();

    await modal.getByRole('button', { name: 'Gửi yêu cầu' }).click();
    await expect(modal.locator('.ant-form-item-explain-error')).not.toHaveCount(0);

    await pickOption(page, modal.locator('#reason'), 'Hàng lỗi / hư hỏng');
    await modal.locator('#description').fill('Đế giày bị bong keo sau 2 ngày');
    await modal.locator('#bankName').fill('Vietcombank');
    await modal.locator('#bankAccount').fill('0123456789');
    await modal.locator('#accountHolder').fill('NGUYEN VAN A');
    await modal.getByRole('button', { name: 'Gửi yêu cầu' }).click();
    await expect(page.getByText('Chờ duyệt').first()).toBeVisible();

    const { requests } = await api.get<{ requests: { code: string }[] }>(
      `/orders/${order.code}/returns`,
      user.accessToken,
    );
    const returnCode = requests[0].code;

    // Quản trị xử lý trong ngăn kéo chi tiết
    await loginAs(await api.admin());
    await page.goto('/admin/returns');
    await page.getByText(returnCode).click();
    const drawer = page.locator('.ant-drawer');
    await expect(drawer.getByText('Vietcombank · 0123456789')).toBeVisible();
    for (const action of ['Duyệt yêu cầu', 'Đã nhận hàng']) {
      await drawer.getByRole('button', { name: action }).click();
      await page.locator('.ant-modal').getByRole('button', { name: 'Xác nhận' }).click();
      await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);
    }
    await drawer.getByRole('button', { name: 'Hoàn tất' }).click();
    await expect(page.locator('.ant-modal').getByLabel(/Số tiền đã hoàn/)).toBeVisible();
    await page.locator('.ant-modal').getByRole('button', { name: 'Xác nhận' }).click();
    await expect(drawer.getByText('Đã hoàn')).toBeVisible();

    const admin = await api.admin();
    const done = await api.get<{ status: string; refundAmount: number; maxRefund: number }>(
      `/admin/returns/${returnCode}`,
      admin.accessToken,
    );
    expect(done.status).toBe('COMPLETED');
    expect(done.refundAmount).toBe(done.maxRefund);

    // Khách thấy kết quả trên trang đơn
    await loginAs(user);
    await page.goto(`/orders/${order.code}`);
    await expect(page.getByText('Đã hoàn').first()).toBeVisible();
  });
});
