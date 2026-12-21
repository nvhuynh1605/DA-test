import { expect, test } from './support/fixtures';

test('PWA: manifest + icon cài đặt hợp lệ', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/icons/apple-touch-icon.png');

  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ short_name: 'DAT', display: 'standalone', scope: '/', theme_color: '#0ea5e9' });
  const sizes = manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes}/${icon.purpose}`);
  expect(sizes).toEqual(expect.arrayContaining(['192x192/any', '512x512/any', '512x512/maskable']));
  for (const icon of manifest.icons as { src: string }[]) {
    const response = await request.get(icon.src);
    expect(response.ok(), icon.src).toBeTruthy();
  }
  const offline = await request.get('/offline.html');
  expect(await offline.text()).toContain('Bạn đang offline');
});

test('PWA: báo mất mạng / có mạng lại', async ({ page, context, allowedConsoleErrors }) => {
  allowedConsoleErrors.push(/ERR_INTERNET_DISCONNECTED/);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

  await context.setOffline(true);
  const banner = page.getByRole('status').filter({ hasText: 'Bạn đang offline' });
  await expect(banner).toBeVisible();

  await context.setOffline(false);
  await expect(banner).toBeHidden();
  await expect(page.getByText('Đã có kết nối mạng trở lại')).toBeVisible();
});

test('PWA: nút "Cài ứng dụng" hiện khi trình duyệt cho phép cài', async ({ page }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const install = footer.getByRole('button', { name: 'Cài ứng dụng DAT' });
  await expect(install).toHaveCount(0);

  // Giả lập sự kiện Chrome bắn ra khi trang đủ điều kiện cài
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & Record<string, unknown>;
    event.prompt = async () => {
      (window as unknown as Record<string, unknown>).__installPrompted = true;
    };
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(event);
  });
  await install.click();
  await expect(page.getByText('Đã cài DAT lên thiết bị')).toBeVisible();
  await expect(install).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__installPrompted)).toBe(true);
});
