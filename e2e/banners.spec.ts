import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

type AdminBanner = { id: string; title: string; imageUrl: string; clicks: number };

/** Ảnh PNG vẽ bằng canvas trong trình duyệt (backend kiểm tra ảnh thật) */
async function pngImage(page: Page, width: number, height: number, from: string, to: string) {
  const base64 = await page.evaluate(
    ([w, h, c1, c2]) => {
      const canvas = document.createElement('canvas');
      canvas.width = Number(w);
      canvas.height = Number(h);
      const ctx = canvas.getContext('2d')!;
      const gradient = ctx.createLinearGradient(0, 0, Number(w), Number(h));
      gradient.addColorStop(0, String(c1));
      gradient.addColorStop(1, String(c2));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, Number(w), Number(h));
      return canvas.toDataURL('image/png').split(',')[1];
    },
    [width, height, from, to] as const,
  );
  return Buffer.from(base64, 'base64');
}

test('banner trang chủ: soạn có xem trước, hiện theo lịch / thứ tự, đếm lượt bấm, tắt => về khối mặc định', async ({
  page,
  api,
  loginAs,
}) => {
  const admin = await api.admin();
  const suffix = Date.now();
  const heroTitle = `Sale cuối năm ${suffix}`;
  const created: string[] = [];

  try {
    // 1. Chưa có banner => trang chủ dùng khối giới thiệu mặc định
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /Mua sắm dễ dàng/ })).toBeVisible();

    // 2. Quản trị: thêm banner đầu trang qua giao diện
    await loginAs(admin);
    await page.goto('/admin/banners');
    await expect(page.locator('.ant-menu-item-selected')).toContainText('Banner trang chủ');
    await page.getByRole('button', { name: 'Thêm banner' }).click();
    const modal = page.locator('.ant-modal');
    await expect(modal.getByText('Chọn ảnh để xem trước banner')).toBeVisible();
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(modal.getByText('Vui lòng chọn ảnh banner')).toBeVisible();

    await modal
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: 'sale.png',
        mimeType: 'image/png',
        buffer: await pngImage(page, 1600, 600, '#0f172a', '#0e7490'),
      });
    await modal.locator('#title').fill(heroTitle);
    await modal.locator('#subtitle').fill('Giảm đến 50% cho đồ thể thao');
    await expect(modal.locator('#buttonText')).toBeDisabled(); // chưa có đường dẫn
    await modal.locator('#linkUrl').fill('javascript:alert(1)');
    await expect(modal.getByText('Đường dẫn phải bắt đầu bằng / hoặc https://')).toBeVisible();
    await modal.locator('#linkUrl').fill('/products?category=the-thao');
    await modal.locator('#buttonText').fill('Mua ngay');
    // Xem trước cập nhật theo nội dung đang soạn
    await expect(modal.getByRole('heading', { name: heroTitle })).toBeVisible();
    await expect(modal.getByText('Mua ngay')).toBeVisible();
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.locator('.ant-modal-wrap:visible')).toHaveCount(0);

    const heroRow = page.locator('.ant-table-row', { hasText: heroTitle });
    await expect(heroRow).toContainText('Đang hiện');
    await expect(heroRow).toContainText('Luôn hiện');

    const banners = await api.get<AdminBanner[]>('/admin/banners', admin.accessToken);
    const hero = banners.find((b) => b.title === heroTitle)!;
    created.push(hero.id);

    // Thêm qua API: 1 banner đầu trang thứ 2 (chữ tối), 1 banner chờ lịch, 1 banner giữa trang
    const make = async (body: object) => {
      const banner = await api.call<AdminBanner>(
        'POST',
        '/admin/banners',
        { imageUrl: hero.imageUrl, ...body },
        admin.accessToken,
      );
      created.push(banner.id);
      return banner;
    };
    await make({ placement: 'HERO', title: `Hàng mới về ${suffix}`, textStyle: 'DARK' });
    await make({
      placement: 'HERO',
      title: `Chưa tới lịch ${suffix}`,
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await make({
      placement: 'HOME_MIDDLE',
      title: `Giữa trang ${suffix}`,
      textStyle: 'NONE',
      linkUrl: '/products',
    });

    // 3. Đưa banner thứ 2 lên đầu bằng nút sắp xếp
    await page.reload();
    await expect(page.locator('.ant-table-row', { hasText: `Chưa tới lịch ${suffix}` })).toContainText('Chờ tới lịch');
    await page.getByRole('button', { name: `Lên trên: Hàng mới về ${suffix}` }).click();
    await expect(page.locator('.ant-table-row').first()).toContainText(`Hàng mới về ${suffix}`);

    // 4. Trang chủ: carousel theo thứ tự mới, không có banner chưa tới lịch; banner giữa trang hiện bằng ảnh
    await page.goto('/');
    const carousel = page.getByRole('region', { name: 'Banner khuyến mãi' });
    await expect(carousel).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /Mua sắm dễ dàng/ })).toHaveCount(0);
    const slides = carousel.getByRole('group');
    await expect(slides.first()).toContainText(`Hàng mới về ${suffix}`);
    await expect(carousel).not.toContainText(`Chưa tới lịch ${suffix}`);
    await expect(page.getByRole('img', { name: `Giữa trang ${suffix}` })).toBeVisible();

    // 5. Chuyển slide bằng chấm, bấm banner => tới đúng trang, lượt bấm được ghi
    await carousel.getByRole('button', { name: 'Xem banner 2' }).click();
    const heroLink = carousel.getByRole('link', { name: new RegExp(heroTitle) });
    await expect(heroLink).toBeInViewport();
    await heroLink.click();
    await expect(page).toHaveURL(/\/products\?category=the-thao/);
    await expect
      .poll(
        async () =>
          (await api.get<AdminBanner[]>('/admin/banners', admin.accessToken)).find((b) => b.id === hero.id)?.clicks,
      )
      .toBe(1);

    // 6. Tắt hết banner đầu trang => trang chủ trở về khối giới thiệu mặc định
    await page.goto('/admin/banners');
    for (const title of [heroTitle, `Hàng mới về ${suffix}`]) {
      await page.getByRole('switch', { name: `Bật: ${title}` }).click();
      await expect(page.locator('.ant-table-row', { hasText: title })).toContainText('Đang tắt');
    }
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /Mua sắm dễ dàng/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Banner khuyến mãi' })).toHaveCount(0);

    // 7. Thao tác được ghi vào nhật ký
    await page.goto('/admin/audit-logs');
    await expect(page.locator('.ant-table-row', { hasText: 'Sắp xếp banner' }).first()).toContainText('Đầu trang chủ');
  } finally {
    // Database dùng chung giữa các test: dọn banner để trang chủ của test khác không đổi
    for (const id of created) await api.call('DELETE', `/admin/banners/${id}`, undefined, admin.accessToken);
  }
});
