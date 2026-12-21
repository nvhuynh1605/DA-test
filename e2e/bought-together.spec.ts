import { expect, test } from './support/fixtures';

test('thường mua cùng: 2 sản phẩm chung 2 đơn => gợi ý nhau ở trang sản phẩm và giỏ hàng', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const categories = await api.get<{ id: string }[]>('/categories');
  const stamp = Date.now();
  const create = (name: string) =>
    api.call<{ id: string; slug: string }>(
      'POST',
      '/admin/products',
      { name, categoryId: categories[0].id, price: 90_000, stock: 20 },
      admin.accessToken,
    );
  const hide = (id: string, name: string) =>
    api
      .call(
        'PUT',
        `/admin/products/${id}`,
        { name, categoryId: categories[0].id, price: 90_000, stock: 0, active: false },
        admin.accessToken,
      )
      .catch(() => undefined);
  const teaName = `Ấm trà gợi ý ${stamp}`;
  const cupName = `Chén trà gợi ý ${stamp}`;
  const tea = await create(teaName);
  const cup = await create(cupName);

  try {
    const user = await api.register();
    // 1 đơn chung thì chưa đủ để gợi ý
    await api.placeOrder(user, [{ slug: tea.slug }, { slug: cup.slug }]);
    await page.goto(`/products/${tea.slug}`);
    await expect(page.getByRole('heading', { name: teaName, level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Sản phẩm liên quan' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Thường được mua cùng' })).toHaveCount(0);

    await api.placeOrder(user, [{ slug: tea.slug }, { slug: cup.slug }]);
    await page.reload();
    const rail = page.getByRole('region', { name: 'Thường được mua cùng' });
    await expect(rail.getByRole('link', { name: cupName }).first()).toBeVisible();

    // Giỏ hàng có ấm trà => gợi ý chén trà; thêm chén vào giỏ thì không gợi ý nữa
    await loginAs(user);
    await api.call('POST', '/cart/items', { productId: tea.id, quantity: 1 }, user.accessToken);
    await page.goto('/cart');
    const cartRail = page.getByRole('region', { name: 'Khách mua những sản phẩm này thường mua thêm' });
    await expect(cartRail.getByRole('link', { name: cupName }).first()).toBeVisible();
    await api.call('POST', '/cart/items', { productId: cup.id, quantity: 1 }, user.accessToken);
    await page.reload();
    await expect(page.getByRole('link', { name: cupName }).first()).toBeVisible();
    await expect(cartRail.getByRole('link', { name: cupName })).toHaveCount(0);
  } finally {
    await hide(tea.id, teaName);
    await hide(cup.id, cupName);
  }
});
