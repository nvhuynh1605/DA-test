import { expect, test } from './support/fixtures';

type ProductPage = { totalItems: number; items: { slug: string; name: string; price: number }[] };

test('lọc sản phẩm nâng cao: nhiều danh mục, giảm giá, phân loại, khoảng giá, chip điều kiện, URL & Back, mobile', async ({
  page,
  api,
}) => {
  const shoe = await api.get<{ name: string }>('/products/giay-the-thao-runner');
  const expected = await api.get<ProductPage>('/products?category=thoi-trang,the-thao&onSale=true&size=60');
  const filters = page.getByRole('complementary', { name: 'Bộ lọc' });

  await page.goto('/products');
  await expect(page.getByRole('heading', { level: 1, name: 'Tất cả sản phẩm' })).toBeVisible();

  // 1. Bấm nhanh liên tiếp 3 lựa chọn => cộng dồn đủ cả 3 (không mất lựa chọn nào)
  await filters.getByRole('checkbox', { name: /Thời trang/ }).click();
  await filters.getByRole('checkbox', { name: /Thể thao/ }).click();
  await filters.getByRole('checkbox', { name: /Đang giảm giá/ }).click();
  await expect(page).toHaveURL(/category=thoi-trang%2Cthe-thao/);
  await expect(page).toHaveURL(/onSale=1/);
  for (const name of [/Thời trang/, /Thể thao/, /Đang giảm giá/]) {
    await expect(filters.getByRole('checkbox', { name })).toBeChecked();
  }
  await expect(page.getByText(`${expected.totalItems} sản phẩm`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bỏ lọc Thể thao' })).toBeVisible();

  // 2. Phân loại (chỉ hiện khi có sản phẩm có phân loại trong kết quả): Kích cỡ 42 => chỉ còn đôi giày
  await filters.getByRole('button', { name: 'Kích cỡ: 42' }).click();
  await expect(page).toHaveURL(/option=K%C3%ADch\+c%E1%BB%A1%3A42|option=K%C3%ADch%20c%E1%BB%A1%3A42/);
  const cards = page.locator('main ul.grid > li');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText(shoe.name);
  await expect(filters.getByRole('button', { name: 'Kích cỡ: 42' })).toHaveAttribute('aria-pressed', 'true');

  // Bỏ điều kiện bằng chip × ; Back quay lại đúng bộ lọc trước
  await page.getByRole('button', { name: 'Bỏ lọc Kích cỡ: 42' }).click();
  await expect(page).not.toHaveURL(/option=/);
  await expect(cards).toHaveCount(Math.min(expected.totalItems, 12));
  await page.goBack();
  await expect(cards).toHaveCount(1);
  await page.goForward();
  await expect(page).not.toHaveURL(/option=/);

  // 3. Khoảng giá: từ > đến => báo lỗi, không áp dụng được; sửa lại => kết quả nằm trong khoảng
  const from = filters.getByRole('spinbutton', { name: 'Từ' });
  const to = filters.getByRole('spinbutton', { name: 'Đến' });
  await from.fill('300000');
  await to.fill('200000');
  await expect(filters.getByText('Giá "từ" phải nhỏ hơn giá "đến"')).toBeVisible();
  await expect(filters.getByRole('button', { name: 'Áp dụng' })).toBeDisabled();
  await to.fill('600000');
  await filters.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page).toHaveURL(/minPrice=300000&maxPrice=600000/);
  const inRange = await api.get<ProductPage>(
    '/products?category=thoi-trang,the-thao&onSale=true&minPrice=300000&maxPrice=600000&size=60',
  );
  await expect(cards).toHaveCount(inRange.totalItems);
  await expect(page.getByRole('button', { name: /^Bỏ lọc 300\.000/ })).toBeVisible();

  // 4. Xoá tất cả => về danh sách đầy đủ (giữ từ khoá tìm kiếm nếu có)
  await page.getByRole('button', { name: 'Xoá tất cả' }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(filters.getByRole('checkbox', { name: /Thời trang/ })).not.toBeChecked();

  // 5. Mobile: bộ lọc trong ngăn kéo, nút xem kết quả hiện số sản phẩm
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /^filter Bộ lọc|^Bộ lọc/ }).click();
  const drawer = page.locator('.ant-drawer');
  await drawer.getByRole('checkbox', { name: /Hàng mới/ }).click();
  await expect(page).toHaveURL(/new=1/);
  const fresh = await api.get<ProductPage>('/products?newArrival=true&size=60');
  await drawer.getByRole('button', { name: `Xem ${fresh.totalItems} sản phẩm` }).click();
  await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
  await expect(cards).toHaveCount(fresh.totalItems);
});
