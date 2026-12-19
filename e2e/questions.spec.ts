import { expect, test } from './support/fixtures';

const SLUG = 'binh-giu-nhiet-750ml';

test('hỏi đáp: khách hỏi, quản trị trả lời, khách nhận thông báo và thấy câu trả lời', async ({
  page,
  api,
  loginAs,
}) => {
  const user = await api.register('Khách Hỏi Đáp');
  const question = `Bình có giữ đá qua đêm không shop? (${Date.now()})`;
  const answer = `Chào bạn, bình giữ lạnh tới 24 giờ nên giữ đá qua đêm thoải mái nhé! (${Date.now()})`;

  await page.goto(`/products/${SLUG}`);
  const qa = page.locator('#qa');
  await expect(qa.getByText('Đăng nhập để đặt câu hỏi')).toBeVisible();

  await loginAs(user);
  await page.goto(`/products/${SLUG}`);
  await qa.locator('textarea').fill('Ngắn');
  await qa.getByRole('button', { name: 'Gửi câu hỏi' }).click();
  await expect(qa.getByText('Câu hỏi từ 10 đến 500 ký tự')).toBeVisible();
  await qa.locator('textarea').fill(question);
  await qa.getByRole('button', { name: 'Gửi câu hỏi' }).click();
  await expect(qa.getByText('Câu hỏi của bạn')).toBeVisible();
  await expect(qa.getByText(question)).toBeVisible();
  await expect(qa.getByText('Chờ trả lời')).toBeVisible();

  // Quản trị trả lời
  await loginAs(await api.admin());
  await page.goto('/admin/questions');
  await page.getByRole('button', { name: `Trả lời: ${question}` }).click();
  const modal = page.locator('.ant-modal');
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(modal.getByText('Vui lòng nhập câu trả lời')).toBeVisible();
  await modal.locator('textarea').fill(answer);
  await modal.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);
  await expect(page.getByText(question)).toHaveCount(0);

  // Khách: thông báo => mở trang sản phẩm tại mục Hỏi đáp
  await loginAs(user);
  await page.goto('/notifications');
  await page.locator('li > button', { hasText: 'Cửa hàng đã trả lời câu hỏi của bạn' }).first().click();
  await expect(page).toHaveURL(new RegExp(`/products/${SLUG}#qa$`));
  await expect(qa.getByText(answer)).toBeVisible();
  await expect(qa.getByText('DAT trả lời').first()).toBeVisible();
  await expect(qa).toBeInViewport();
});
