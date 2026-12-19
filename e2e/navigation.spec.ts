import { expect, test } from './support/fixtures';

const PRODUCT = '/products/binh-giu-nhiet-750ml';

test.describe('Điều hướng', () => {
  for (const id of ['qa', 'reviews']) {
    test(`tải thẳng link #${id} => cuộn tới mục đó khi trang đã tải xong`, async ({ page }) => {
      await page.goto(`${PRODUCT}#${id}`);
      const section = page.locator(`#${id}`);
      await expect(section).toBeInViewport();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      const top = await section.evaluate((el) => el.getBoundingClientRect().top);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top).toBeLessThan(300);
    });
  }

  test('chuyển trang không có hash => lên đầu trang', async ({ page }) => {
    await page.goto('/products');
    await page.evaluate(() => window.scrollTo(0, 800));
    await page.locator('a[href^="/products/"]').first().click();
    await expect(page).toHaveURL(/\/products\/[^/]+$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('đổi ngôn ngữ sang tiếng Anh và ngược lại', async ({ page }) => {
    await page.goto('/');
    await page.locator('.ant-segmented-item', { hasText: 'EN' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.locator('.ant-segmented-item', { hasText: 'VI' }).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  });

  test('trang không tồn tại => trang 404', async ({ page }) => {
    await page.goto('/khong-co-trang-nay');
    await expect(page.getByText('Không tìm thấy trang')).toBeVisible();
  });
});
