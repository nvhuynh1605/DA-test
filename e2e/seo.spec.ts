import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

const LAMP = 'den-ban-led';
const API = 'http://localhost:8080/api';

const meta = (page: Page, selector: string) => page.locator(`head ${selector}`);

async function jsonLd(page: Page) {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.flatMap((text) => JSON.parse(text) as Record<string, unknown>[]);
}

test('SEO: thẻ meta + JSON-LD trang sản phẩm, noindex trang riêng tư, robots.txt, link chia sẻ có thẻ OG', async ({
  page,
  context,
  api,
  loginAs,
  request,
}) => {
  const lamp = await api.product(LAMP);

  // 1. Trang chủ: JSON-LD WebSite có ô tìm kiếm
  await page.goto('/');
  await expect(page).toHaveTitle('DAT – Mua sắm thông minh, giá tốt mỗi ngày');
  await expect.poll(async () => (await jsonLd(page)).map((d) => d['@type'])).toContain('WebSite');

  // 2. Trang sản phẩm: title, mô tả, canonical, og:*, JSON-LD Product + BreadcrumbList
  await page.goto(`/products/${LAMP}`);
  await expect(page).toHaveTitle(`${lamp.name} | DAT`);
  await expect(meta(page, 'link[rel="canonical"]')).toHaveAttribute('href', `http://localhost:5173/products/${LAMP}`);
  await expect(meta(page, 'meta[property="og:type"]')).toHaveAttribute('content', 'product');
  await expect(meta(page, 'meta[property="og:title"]')).toHaveAttribute('content', lamp.name);
  await expect(meta(page, 'meta[name="description"]')).toHaveAttribute('content', /^.{10,}$/);
  await expect(meta(page, 'meta[name="robots"]')).toHaveCount(0);
  const data = await jsonLd(page);
  const product = data.find((d) => d['@type'] === 'Product') as {
    name: string;
    offers: { priceCurrency: string; price: number; availability: string };
  };
  expect(product.name).toBe(lamp.name);
  expect(product.offers).toMatchObject({
    priceCurrency: 'VND',
    price: lamp.price,
    availability: 'https://schema.org/InStock',
  });
  expect(data.map((d) => d['@type'])).toContain('BreadcrumbList');

  // 3. Danh mục: được lập chỉ mục; tìm kiếm / lọc thêm => noindex, không canonical
  await page.goto('/products?category=nha-cua');
  await expect(meta(page, 'link[rel="canonical"]')).toHaveAttribute(
    'href',
    'http://localhost:5173/products?category=nha-cua',
  );
  await expect(meta(page, 'meta[name="robots"]')).toHaveCount(0);
  await page.goto('/products?q=den');
  await expect(page).toHaveTitle('Kết quả tìm kiếm "den" | DAT');
  await expect(meta(page, 'meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(meta(page, 'link[rel="canonical"]')).toHaveCount(0);

  // 4. Trang riêng tư / 404: noindex; rời trang thì trả lại tiêu đề mặc định
  await loginAs(await api.register());
  await page.goto('/cart');
  await expect(page).toHaveTitle('Giỏ hàng | DAT');
  await expect(meta(page, 'meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('link', { name: 'Trang chủ' }).first().click();
  await expect(page).toHaveURL('http://localhost:5173/');
  await expect(page).toHaveTitle('DAT – Mua sắm thông minh, giá tốt mỗi ngày');
  await expect(meta(page, 'meta[name="robots"]')).toHaveCount(0);
  await page.goto('/khong-co-trang-nay');
  await expect(meta(page, 'meta[name="robots"]')).toHaveAttribute('content', /noindex/);

  // 5. robots.txt: chặn trang riêng tư, khai báo sitemap của backend
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /admin');
  expect(robots).toContain('Disallow: /checkout');
  expect(robots).toContain(`Sitemap: ${API}/seo/sitemap.xml`);
  const sitemap = await (await request.get(`${API}/seo/sitemap.xml`)).text();
  expect(sitemap).toContain(`<loc>http://localhost:5173/products/${LAMP}</loc>`);

  // 6. Nút chia sẻ (máy không có bảng chia sẻ) => sao chép link trang chia sẻ của backend
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:5173' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto(`/products/${LAMP}`);
  await page.getByRole('button', { name: 'Chia sẻ sản phẩm' }).click();
  await expect(page.getByText('Đã sao chép liên kết')).toBeVisible();
  const shareUrl = await page.evaluate(() => navigator.clipboard.readText());
  expect(shareUrl).toBe(`${API}/share/products/${LAMP}`);

  // Crawler (không chạy JS) đọc được thẻ OG ở link chia sẻ; người dùng được chuyển về trang sản phẩm
  const share = await (await request.get(shareUrl, { maxRedirects: 0 })).text();
  expect(share).toContain(`<meta property="og:title" content="${lamp.name}">`);
  expect(share).toContain('<meta property="product:price:currency" content="VND">');
  await page.goto(shareUrl);
  await expect(page).toHaveURL(`http://localhost:5173/products/${LAMP}`);
  await expect(page.getByRole('heading', { level: 1, name: lamp.name })).toBeVisible();
});
