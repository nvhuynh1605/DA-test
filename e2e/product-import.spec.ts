import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

/** Bấm nút tải file trong trang, trả về nội dung file */
async function downloadVia(page: Page, button: string) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).click(),
  ]);
  return { name: download.suggestedFilename(), buffer: await readFile(await download.path()) };
}

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

test('nhập sản phẩm từ Excel: xuất → nhập lại không đổi, file hỏng báo lỗi, nhập file mẫu tạo sản phẩm', async ({
  page,
  api,
  loginAs,
  allowedConsoleErrors,
}) => {
  const admin = await api.admin();
  await loginAs(admin);
  await page.goto('/admin/products');
  await page.getByRole('button', { name: 'Nhập Excel' }).click();
  const drawer = page.locator('.ant-drawer');
  await expect(drawer.getByText('Nhập sản phẩm từ Excel')).toBeVisible();
  const fileInput = drawer.locator('input[type=file]');

  // 1. Xuất danh sách hiện có rồi nhập lại nguyên vẹn => mọi dòng không đổi, nút Nhập bị khoá
  const exported = await downloadVia(page, 'Xuất sản phẩm hiện có');
  expect(exported.name).toMatch(/^san-pham-\d{8}-\d{4}\.xlsx$/);
  await fileInput.setInputFiles({ name: exported.name, mimeType: XLSX, buffer: exported.buffer });
  await expect(drawer.getByText('Không có gì thay đổi so với dữ liệu hiện tại.')).toBeVisible();
  await expect(drawer.getByRole('button', { name: /^Nhập 0 sản phẩm/ })).toBeDisabled();

  // 2. File không phải Excel => báo lỗi, vẫn ở bước chọn file (request 400 là cố ý)
  allowedConsoleErrors.push(/status of 400.*\/admin\/products\/import\?dryRun=true/);
  await drawer.getByRole('button', { name: 'Chọn file khác' }).click();
  await fileInput.setInputFiles({ name: 'hong.xlsx', mimeType: XLSX, buffer: Buffer.from('không phải excel') });
  await expect(drawer.getByText('File không phải định dạng Excel .xlsx hoặc đã bị hỏng')).toBeVisible();

  // 3. File mẫu (2 dòng ví dụ) => 2 thêm mới => nhập
  const template = await downloadVia(page, 'Tải file mẫu');
  expect(template.name).toBe('mau-nhap-san-pham.xlsx');
  await fileInput.setInputFiles({ name: template.name, mimeType: XLSX, buffer: template.buffer });
  await expect(drawer.locator('.ant-tag', { hasText: '2 thêm mới' })).toBeVisible();
  await expect(drawer.locator('.ant-table-row')).toHaveCount(2);
  await expect(drawer.locator('.ant-table-row').first()).toContainText('Áo khoác gió chống nước');
  await drawer.getByRole('button', { name: 'Nhập 2 sản phẩm' }).click();
  await expect(page.getByText('Đã nhập: 2 sản phẩm mới, 0 sản phẩm cập nhật')).toBeVisible();
  await expect(page.locator('.ant-drawer-open')).toHaveCount(0);

  const found = await api.get<{ totalItems: number }>(
    `/admin/products?q=${encodeURIComponent('Mũ lưỡi trai thêu chữ')}`,
    admin.accessToken,
  );
  expect(found.totalItems).toBeGreaterThanOrEqual(1);

  // Nhật ký ghi lần nhập (lần xem trước thì không)
  await page.goto('/admin/audit-logs?action=product.import');
  await expect(page.locator('.ant-table-row').first()).toContainText('Nhập sản phẩm từ Excel');
  await expect(page.locator('.ant-table-row').first()).toContainText('Thêm mới:2');
});
