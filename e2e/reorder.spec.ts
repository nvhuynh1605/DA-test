import { expect, money, test } from './support/fixtures';

const LAMP = 'den-ban-led';
const MOUSE = 'chuot-khong-day';

test('mua lại: đơn đã giao thêm lại vào giỏ; dòng hết hàng / đổi giá hiện trong bảng tóm tắt', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const user = await api.register();
  await loginAs(user);

  // 1. Đơn đủ hàng, giá không đổi => sang thẳng giỏ hàng
  const lamp = await api.product(LAMP);
  const mouse = await api.product(MOUSE);
  const first = await api.placeOrder(user, [{ slug: LAMP }, { slug: MOUSE, quantity: 2 }]);
  await api.deliver(first.code);

  await page.goto(`/orders/${first.code}`);
  await page.getByRole('button', { name: 'Mua lại' }).click();
  await expect(page.getByText('Đã thêm 2 sản phẩm vào giỏ hàng')).toBeVisible();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByRole('link', { name: lamp.name }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: mouse.name }).first()).toBeVisible();
  await api.call('DELETE', '/cart', undefined, user.accessToken);

  // 2. Sản phẩm riêng của test: X còn 1 cái (mua hết), Y tăng giá sau khi mua
  const categories = await api.get<{ id: string }[]>('/categories');
  const stamp = Date.now();
  const create = (name: string, price: number, stock: number) =>
    api.call<{ id: string; slug: string }>(
      'POST',
      '/admin/products',
      { name, categoryId: categories[0].id, price, stock },
      admin.accessToken,
    );
  const update = (id: string, name: string, price: number, active: boolean) =>
    api.call(
      'PUT',
      `/admin/products/${id}`,
      { name, categoryId: categories[0].id, price, stock: 0, active },
      admin.accessToken,
    );
  const xName = `Bình hoa mua lại ${stamp}`;
  const yName = `Khay gỗ mua lại ${stamp}`;
  const x = await create(xName, 150_000, 1);
  const y = await create(yName, 100_000, 5);
  try {
    const second = await api.placeOrder(user, [{ slug: x.slug }, { slug: y.slug }]);
    await api.deliver(second.code);
    await update(y.id, yName, 120_000, true);

    await page.goto(`/orders/${second.code}`);
    await page.getByRole('button', { name: 'Mua lại' }).click();
    const dialog = page.getByRole('dialog', { name: 'Đã thêm 1/2 sản phẩm vào giỏ hàng' });
    await expect(dialog).toBeVisible();
    const issues = dialog.getByTestId('reorder-issues');
    await expect(issues.getByText(xName)).toBeVisible();
    await expect(issues.getByText('Hết hàng (hoặc giỏ hàng đã có tối đa)')).toBeVisible();
    const prices = dialog.getByTestId('reorder-prices');
    await expect(prices.getByText(yName)).toBeVisible();
    await expect(prices.getByText(money(100_000))).toBeVisible();
    await expect(prices.getByText(money(120_000))).toBeVisible();

    await dialog.getByRole('button', { name: 'Xem giỏ hàng' }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByRole('link', { name: yName }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: xName })).toHaveCount(0);
  } finally {
    await update(x.id, xName, 150_000, false).catch(() => undefined);
    await update(y.id, yName, 120_000, false).catch(() => undefined);
  }
});
