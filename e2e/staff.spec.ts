import { expect, pickOption, test } from './support/fixtures';

test('phân quyền: tạo vai trò, gán cho nhân viên, nhân viên chỉ thấy phần được phép, thao tác vào nhật ký', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const staff = await api.register('Nhân Viên Thu Ngân');
  const roleName = `Thu ngân E2E ${Date.now()}`;

  // 1. Quản trị: tạo vai trò Đơn hàng + Đổi trả
  await loginAs(admin);
  await page.goto('/admin/staff-roles');
  await expect(page.locator('.ant-menu-item-selected')).toContainText('Vai trò nhân viên');
  await page.getByRole('button', { name: 'Thêm vai trò' }).click();
  const modal = page.locator('.ant-modal');
  await modal.locator('#name').fill(roleName);
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(modal.getByText('Chọn ít nhất 1 quyền')).toBeVisible();
  await modal.getByRole('checkbox', { name: /^Đơn hàng/ }).check();
  await modal.getByRole('checkbox', { name: /^Đổi trả/ }).check();
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);
  const roleRow = page.locator('.ant-table-row', { hasText: roleName });
  await expect(roleRow).toContainText('Đơn hàng');
  await expect(roleRow).toContainText('Đổi trả');

  // 2. Gán vai trò cho tài khoản ở trang Người dùng
  await page.goto('/admin/users');
  await page.getByPlaceholder('Tên, email, số điện thoại').fill(staff.email);
  await page.getByPlaceholder('Tên, email, số điện thoại').press('Enter');
  await page.getByRole('button', { name: 'Đổi quyền của Nhân Viên Thu Ngân' }).click();
  const roleModal = page.locator('.ant-modal');
  await roleModal.getByRole('radio', { name: /Nhân viên/ }).check();
  await expect(roleModal.getByRole('button', { name: 'Lưu' })).toBeDisabled(); // chưa chọn vai trò
  await pickOption(page, roleModal.locator('#staffRole'), roleName);
  await expect(roleModal.locator('.ant-tag', { hasText: 'Đổi trả' })).toBeVisible();
  await roleModal.getByRole('button', { name: 'Lưu' }).click();
  const userRow = page.locator('.ant-table-row', { hasText: staff.email });
  await expect(userRow).toContainText('Nhân viên');
  await expect(userRow).toContainText(roleName);

  // 3. Nhân viên: /admin => tự chuyển sang trang đầu tiên được vào; menu chỉ có phần được phép
  const customer = await api.register('Khách Đặt Hàng');
  const order = await api.placeOrder(customer, [{ slug: 'binh-giu-nhiet-750ml', quantity: 1 }]);
  await loginAs(await api.login(staff.email, staff.password));
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/orders$/);
  const menu = page.locator('aside .ant-menu');
  await expect(menu.locator('.ant-menu-item')).toHaveText(['Đơn hàng', /Đổi trả/]);
  await expect(page.locator('header .ant-tag', { hasText: roleName })).toBeVisible();

  for (const path of ['/admin/products', '/admin/users', '/admin/audit-logs']) {
    await page.goto(path);
    await expect(page.getByText('Bạn không có quyền xem trang này')).toBeVisible();
    await expect(menu).toBeVisible(); // vẫn giữ menu để đi tiếp
  }

  // Nhân viên xử lý đơn
  await page.goto(`/admin/orders?code=${order.code}`);
  await page.getByRole('button', { name: 'Chuyển sang "Đã xác nhận"' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển sang "Đang giao"' })).toBeVisible();

  // 4. Quản trị xem nhật ký: ai, làm gì, chi tiết, link tới đơn
  await loginAs(admin);
  await page.goto(`/admin/audit-logs?q=${order.code}`);
  const logRow = page.locator('.ant-table-row').first();
  await expect(logRow).toContainText('Nhân Viên Thu Ngân');
  await expect(logRow).toContainText(roleName);
  await expect(logRow).toContainText('Đổi trạng thái đơn');
  await expect(logRow).toContainText('Trạng thái mới:Đã xác nhận');
  await logRow.getByRole('link', { name: order.code }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/orders\\?code=${order.code}`));

  // Việc đổi quyền ở bước 2 cũng được ghi
  await page.goto(`/admin/audit-logs?action=user.role&q=${encodeURIComponent(staff.email)}`);
  await expect(page.locator('.ant-table-row').first()).toContainText(`Vai trò:${roleName}`);

  // 5. Vai trò đang có người dùng => nút xoá bị khoá
  await page.goto('/admin/staff-roles');
  await expect(
    page.locator('.ant-table-row', { hasText: roleName }).getByRole('button', { name: `Xoá ${roleName}` }),
  ).toBeDisabled();
});
