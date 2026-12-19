import { expect, money, test } from './support/fixtures';

type Overview = { current: { netSales: number; grossProfit: number; refunds: number } };

test('báo cáo: số liệu khớp API, các tab, xuất Excel', async ({ page, api, loginAs }) => {
  // Đảm bảo có ít nhất 1 đơn đã giao trong 30 ngày qua
  const user = await api.register('Khách Báo Cáo');
  const order = await api.placeOrder(user, [{ slug: 'ao-thun-cotton-basic', quantity: 2 }], {
    paymentMethod: 'BANK_TRANSFER',
  });
  await api.deliver(order.code);
  const admin = await api.admin();
  const overview = await api.get<Overview>('/admin/reports/overview', admin.accessToken);

  await loginAs(admin);
  await page.goto('/admin/reports');
  await expect(page.locator('.ant-menu-item-selected')).toContainText('Báo cáo');
  await expect(page.getByText(money(overview.current.netSales)).first()).toBeVisible();
  await expect(page.getByText(money(overview.current.grossProfit)).first()).toBeVisible();
  await expect(page.getByText('Cấu thành lãi gộp')).toBeVisible();

  // Biểu đồ: phím End hiện kỳ cuối; chế độ bảng
  const chart = page.getByRole('group', { name: /Biểu đồ doanh thu thuần và lãi gộp/ });
  await chart.focus();
  await page.keyboard.press('End');
  await expect(page.locator('[aria-live=polite]')).toContainText('Doanh thu thuần');
  await page.locator('.ant-card-extra').getByText('Bảng').click();
  await expect(page.locator('.ant-card .ant-table')).toBeVisible();

  // Khoảng ngày không có đơn
  await page.goto('/admin/reports?from=2025-01-01&to=2025-01-31');
  await expect(page.getByText('Chưa có đơn đã giao trong khoảng này')).toBeVisible();

  // Sản phẩm: sắp xếp theo lãi gộp lưu trên URL
  await page.goto('/admin/reports?tab=products');
  const byProfit = await api.get<{ products: { name: string }[] }>(
    '/admin/reports/products?sort=GROSS_PROFIT&limit=50',
    admin.accessToken,
  );
  await page.locator('.ant-card-extra').getByText('Lãi gộp').click();
  await expect(page).toHaveURL(/sort=GROSS_PROFIT/);
  await expect(page.locator('.ant-table-row').first()).toContainText(byProfit.products[0].name);

  // Khách hàng & kênh bán
  await page.getByText('Khách hàng & kênh bán').click();
  await expect(page.getByText('Khách mua nhiều nhất')).toBeVisible();
  await expect(page.getByText('Chuyển khoản').first()).toBeVisible();
  await expect(page.getByText('Thành phố Hồ Chí Minh').first()).toBeVisible();

  // Tồn kho: không có chọn ngày, đổi khung thời gian
  await page.getByText('Tồn kho', { exact: true }).click();
  await expect(page.getByText('Giá trị tồn kho')).toBeVisible();
  await expect(page.locator('.ant-picker-range')).toHaveCount(0);
  await page.getByText('60 ngày').click();
  await expect(page).toHaveURL(/days=60/);

  // Xuất Excel
  await page.goto('/admin/reports');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Xuất Excel' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^bao-cao-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.xlsx$/);
});
