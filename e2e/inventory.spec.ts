import { expect, money, test } from './support/fixtures';

const SLUG = 'binh-giu-nhiet-750ml';
type Unit = { productId: string; slug: string; stock: number; costPrice: number | null };

test('kho hàng: nhập kho, kiểm kê, lịch sử, khoá tồn kho ở form sản phẩm', async ({ page, api, loginAs }) => {
  const admin = await api.admin();
  const unitOf = async () =>
    (
      await api.get<{ items: Unit[] }>(`/admin/inventory/units?keyword=binh%20giu%20nhiet`, admin.accessToken)
    ).items.find((u) => u.slug === SLUG)!;
  const product = await api.product(SLUG);
  const before = await unitOf();

  await loginAs(admin);
  await page.goto('/admin/inventory');
  await expect(page.locator('.ant-menu-item-selected')).toContainText('Kho hàng');

  // Phiếu nhập: 7 cái × 120.000
  await page.getByRole('button', { name: 'Tạo phiếu nhập' }).click();
  const drawer = page.locator('.ant-drawer');
  await drawer.locator('#supplier').fill('Công ty Kiểm Thử');
  const picker = drawer.getByRole('combobox', { name: 'Chọn sản phẩm / phân loại 1' });
  await picker.click();
  await picker.fill('binh giu nhiet');
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: product.name }).first().click();
  await drawer.getByRole('spinbutton', { name: 'Số lượng 1' }).fill('7');
  const cost = drawer.getByRole('spinbutton', { name: 'Đơn giá nhập 1' });
  await cost.fill('');
  await cost.fill('120000');
  await expect(drawer.locator('.ant-drawer-footer')).toContainText('840.000');

  // Dòng trùng sản phẩm => báo lỗi
  await drawer.getByRole('button', { name: 'Thêm dòng' }).click();
  const picker2 = drawer.getByRole('combobox', { name: 'Chọn sản phẩm / phân loại 2' });
  await picker2.click();
  await picker2.fill('binh giu nhiet');
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: product.name }).first().click();
  await drawer.getByRole('spinbutton', { name: 'Số lượng 2' }).fill('1');
  await drawer.getByRole('spinbutton', { name: 'Đơn giá nhập 2' }).fill('1000');
  await drawer.getByRole('button', { name: 'Nhập kho' }).click();
  await expect(drawer.getByText('Mỗi sản phẩm / phân loại chỉ được có 1 dòng')).toBeVisible();
  await drawer.getByRole('button', { name: 'Xoá dòng 2' }).click();
  await drawer.getByRole('button', { name: 'Nhập kho' }).click();

  await expect(page).toHaveURL(/tab=receipts.*code=PN/);
  const detail = page.locator('.ant-modal');
  await expect(detail).toContainText('Công ty Kiểm Thử');
  await expect(detail).toContainText('840.000');
  const receiptCode = new URL(page.url()).searchParams.get('code')!;

  const afterReceipt = await unitOf();
  expect(afterReceipt.stock).toBe(before.stock + 7);
  const expectedCost =
    before.costPrice == null || before.stock <= 0
      ? 120_000
      : Math.round((before.stock * before.costPrice + 7 * 120_000) / (before.stock + 7));
  expect(Math.abs(afterReceipt.costPrice! - expectedCost)).toBeLessThanOrEqual(1);

  // Kiểm kê: giảm 2, bắt buộc lý do
  await page.goto('/admin/inventory?q=binh%20giu%20nhiet');
  await page.getByRole('button', { name: `Kiểm kê: ${product.name}` }).click();
  const modal = page.locator('.ant-modal');
  await modal.locator('#newStock').fill(String(afterReceipt.stock - 2));
  await expect(modal.getByText('Chênh lệch: -2')).toBeVisible();
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(modal.getByText('Vui lòng nhập lý do')).toBeVisible();
  await modal.locator('#note').fill('Vỡ 2 bình khi kiểm kê');
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);
  expect((await unitOf()).stock).toBe(afterReceipt.stock - 2);

  // Lịch sử kho của sản phẩm: có dòng nhập kho + kiểm kê, link chứng từ mở phiếu nhập
  await page.locator('.ant-table-row', { hasText: product.name }).getByRole('button', { name: 'Lịch sử' }).click();
  await expect(page).toHaveURL(new RegExp(`tab=movements.*productId=${product.id}`));
  const rows = page.locator('.ant-table-tbody');
  await expect(rows).toContainText('Vỡ 2 bình khi kiểm kê');
  await expect(rows).toContainText(receiptCode);
  await rows.getByRole('link', { name: receiptCode }).click();
  await expect(page.locator('.ant-modal')).toContainText(money(840_000));

  // Form sửa sản phẩm: ô tồn kho bị khoá, có ô ngưỡng sắp hết hàng
  await page.goto('/admin/products');
  await page.getByPlaceholder('Tìm theo tên sản phẩm').fill(product.name);
  await page.getByPlaceholder('Tìm theo tên sản phẩm').press('Enter');
  await page.getByRole('button', { name: `Sửa ${product.name}` }).click();
  await expect(page.locator('.ant-modal #stock')).toBeDisabled();
  await expect(page.locator('.ant-modal #lowStockThreshold')).toBeVisible();
});
