import { expect, test } from './support/fixtures';
import { uniqueEmail } from './support/api';

const LAMP = 'den-ban-led';

test('giới thiệu bạn bè: bạn đăng ký bằng link, đơn đầu giao xong thì cả hai được điểm', async ({
  page,
  browser,
  api,
  loginAs,
}) => {
  const referrer = await api.register('Trần Thị Mai');
  const { code } = await api.get<{ code: string }>('/account/referral', referrer.accessToken);

  // 1. Bạn bè mở link giới thiệu ở trình duyệt khác (chưa đăng nhập) và đăng ký
  const friendContext = await browser.newContext();
  const friendPage = await friendContext.newPage();
  await friendPage.goto(`/register?ref=${code.toLowerCase()}`);
  await expect(friendPage.getByText('Mai mời bạn mua sắm tại DAT')).toBeVisible();
  await expect(friendPage.getByText(/nhận thêm 100 điểm thưởng/)).toBeVisible();

  // Rời trang rồi quay lại: mã vẫn được nhớ
  await friendPage.goto('/register');
  await expect(friendPage.getByText('Mai mời bạn mua sắm tại DAT')).toBeVisible();

  const email = uniqueEmail();
  const password = 'Matkhau123';
  await friendPage.getByLabel('Họ và tên').fill('Lê Văn Bình');
  await friendPage.getByLabel('Email').fill(email);
  await friendPage.getByLabel('Số điện thoại').fill('0912345678');
  await friendPage.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await friendPage.getByLabel('Xác nhận mật khẩu').fill(password);
  await friendPage.getByRole('checkbox').check();
  await friendPage.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(friendPage.getByText('Tạo tài khoản thành công!')).toBeVisible();
  expect(await friendPage.evaluate(() => localStorage.getItem('dat.referralCode'))).toBeNull();
  await friendContext.close();

  // 2. Người mời thấy bạn đang chờ đơn đầu tiên
  await loginAs(referrer);
  await page.goto('/account');
  const card = page.getByRole('region', { name: 'Giới thiệu bạn bè' });
  await expect(card.getByTestId('referral-code')).toHaveText(code);
  await expect(card.getByRole('textbox', { name: 'Link giới thiệu' })).toHaveValue(
    new RegExp(`/register\\?ref=${code}$`),
  );
  await expect(card.getByTestId('referral-invited')).toContainText('1');
  await expect(card.getByText('Lê V***')).toBeVisible();
  await expect(card.getByText('Chờ đơn đầu tiên')).toBeVisible();

  // 3. Đơn đầu tiên của bạn được giao => người mời +200 điểm
  const friend = await api.login(email, password);
  const order = await api.placeOrder(friend, [{ slug: LAMP }]);
  await api.deliver(order.code);

  await page.reload();
  await expect(card.getByText('+200 điểm')).toBeVisible();
  await expect(card.getByTestId('referral-completed')).toContainText('1');
  await expect(card.getByTestId('referral-points')).toContainText('200');

  await page.goto('/notifications');
  await expect(page.getByText('Bạn nhận 200 điểm giới thiệu')).toBeVisible();
});
