import { expect, money, pickOption, test } from './support/fixtures';

const LAMP = 'den-ban-led'; // 349.000đ
const SHOE = 'giay-the-thao-runner'; // 699.000đ, có phân loại

test('mua kèm giảm giá: quản trị tạo ưu đãi, khách thêm cả bộ từ trang sản phẩm, giỏ hàng và thanh toán được giảm', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const lamp = await api.product(LAMP);
  const shoe = await api.product(SHOE);
  const name = `Combo đi làm ${Date.now()}`;
  const discount = Math.floor((lamp.price * 10) / 100) + Math.floor((shoe.price * 10) / 100);
  let bundleId: string | undefined;

  try {
    // 1. Quản trị: tạo ưu đãi 10% cho đèn + giày, xem trước giá bộ
    await loginAs(admin);
    await page.goto('/admin/bundles');
    await page.getByRole('button', { name: 'Thêm ưu đãi' }).click();
    const modal = page.getByRole('dialog', { name: 'Thêm ưu đãi' });
    await modal.getByLabel('Tên ưu đãi').fill(name);
    const picker = modal.getByRole('combobox', { name: 'Tìm sản phẩm để thêm' });
    await pickOption(page, picker, lamp.name, 'Đèn bàn');
    await pickOption(page, picker, shoe.name, 'Runner');
    await expect(modal.getByText('Sản phẩm trong bộ (2/4)')).toBeVisible();
    await expect(modal.getByText(money(lamp.price + shoe.price - discount))).toBeVisible();
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText('Đã lưu ưu đãi')).toBeVisible();

    const row = page.getByRole('row', { name: new RegExp(name) });
    await expect(row.getByText('Đang áp dụng')).toBeVisible();
    await expect(row.getByText('-10%')).toBeVisible();
    const bundles = await api.call<{ id: string; name: string }[]>(
      'GET',
      '/admin/bundles',
      undefined,
      admin.accessToken,
    );
    bundleId = bundles.find((b) => b.name === name)?.id;
    expect(bundleId).toBeTruthy();

    // 2. Khách: trang sản phẩm hiện khối mua kèm; giày phải chọn phân loại trước khi thêm cả bộ
    const customer = await api.register();
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await loginAs(customer);
    await page.goto(`/products/${LAMP}`);
    const card = page.getByRole('article', { name });
    await expect(card).toBeVisible();
    await expect(card.getByText('Đang xem')).toBeVisible();
    await expect(card.getByText(`Tiết kiệm ${money(discount)}`)).toBeVisible();

    await card.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }).click();
    await expect(page.getByText(`Vui lòng chọn phân loại cho "${shoe.name}"`)).toBeVisible();
    const variant = shoe.variants.find((v) => v.stock > 0)!;
    await pickOption(page, card.getByRole('combobox', { name: new RegExp(shoe.name) }), variant.name);
    await card.getByRole('button', { name: 'Thêm cả bộ vào giỏ' }).click();
    await expect(page.getByText('Đã thêm cả bộ vào giỏ hàng')).toBeVisible();

    // 3. Giỏ hàng: dòng giảm mua kèm + tên ưu đãi, từng dòng ghi phần được giảm
    await page.goto('/cart');
    const summary = page.locator('aside');
    await expect(summary.getByText('Giảm giá mua kèm')).toBeVisible();
    await expect(summary.getByText(`-${money(discount)}`).first()).toBeVisible();
    await expect(summary.getByText(name)).toBeVisible();
    await expect(page.getByText(`Mua kèm: -${money(Math.floor((lamp.price * 10) / 100))}`)).toBeVisible();

    // 4. Thanh toán: tổng tiền đã trừ giảm mua kèm
    await page.getByRole('button', { name: 'Thanh toán' }).click();
    await expect(page.getByText('Giảm giá mua kèm')).toBeVisible();
    await expect(page.getByText(`-${money(discount)}`).first()).toBeVisible();

    // 5. Tắt ưu đãi => giỏ hàng hết giảm
    await api.call('PATCH', `/admin/bundles/${bundleId}/active`, { active: false }, admin.accessToken);
    await page.goto('/cart');
    await expect(page.getByText(name)).toHaveCount(0);
    await expect(page.getByText('Giảm giá mua kèm')).toHaveCount(0);
  } finally {
    if (bundleId) await api.call('DELETE', `/admin/bundles/${bundleId}`, undefined, admin.accessToken);
  }
});
