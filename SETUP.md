# DAT – Website bán hàng (Frontend)

## Stack

| Mục đích        | Thư viện                                                     |
| --------------- | ------------------------------------------------------------ |
| Framework       | React 19 + TypeScript + Vite 8                               |
| UI              | Ant Design 6 + Tailwind CSS v4                               |
| Routing         | React Router 7 (các trang phụ được lazy-load)                |
| Gọi API / cache | @tanstack/react-query 5 (`src/lib/query.ts`)                 |
| Form & validate | react-hook-form + zod (trang khách), antd Form (trang admin) |
| Đa ngôn ngữ     | i18next + react-i18next (vi mặc định, en)                    |
| Animation       | motion (dùng `LazyMotion` + `m` cho nhẹ)                     |
| Carousel        | embla-carousel-react                                         |
| Gộp className   | clsx + tailwind-merge (hàm `cn()`)                           |
| Lint / format   | oxlint + prettier (tự sắp xếp class Tailwind)                |

## Chạy dự án

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + build production vào dist/
npm run preview      # xem thử bản build
npm run lint         # oxlint
npm run format       # prettier --write
npm run typecheck    # tsc
```

Chạy kèm backend (`../dat-backend`): tạo file `.env` (không commit) với nội dung

```
VITE_API_URL=http://localhost:8080/api
# Tuỳ chọn — đăng nhập bằng Google (xem mục "Đăng nhập Google" bên dưới). Để trống => ẩn nút Google.
VITE_GOOGLE_CLIENT_ID=
# Tuỳ chọn — địa chỉ thật của cửa hàng cho canonical / og:url (vd https://dat.vn). Để trống => địa chỉ đang mở.
VITE_SITE_URL=
```

rồi chạy lại `npm run dev`.

## Kiểm tra tự động (CI)

Mỗi lần push lên `main` hoặc mở pull request, GitHub Actions (`.github/workflows/ci.yml`) chạy lần lượt:
`npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build`. Chạy đủ 4 lệnh này trước khi push để khỏi lỗi CI.

> Trên Windows có `core.autocrlf=true`, `format:check` có thể báo lỗi ở vài file chỉ vì xuống dòng CRLF; CI chạy trên Linux nên
> không bị. Kiểm tra cục bộ bằng `npx prettier --check --end-of-line auto .`.

## Kiểm thử E2E (Playwright)

Thư mục `e2e/` chứa các kịch bản chạy trên trình duyệt thật với backend thật: mua hàng (giỏ khách → đăng nhập → thanh toán COD →
quản trị xác nhận), phân loại & đổi trả/hoàn tiền, ví voucher, hỏi đáp + thông báo, kho hàng, báo cáo (đối chiếu số với API,
xuất Excel), phân quyền nhân viên + nhật ký thao tác, nhập sản phẩm từ Excel, SEO, mua lại đơn cũ, nhắc giỏ hàng bỏ quên, thường mua cùng, xác thực 2 lớp, giới thiệu bạn bè, PWA
(manifest, báo mất mạng, nút cài) và điều hướng (cuộn tới `#qa`/`#reviews`, đổi ngôn ngữ, 404). Test tự kiểm tra **không có lỗi console** (kể cả
request trả 4xx/5xx), nên một request lỗi “vô hại” cũng làm test đỏ. Test cố ý gây lỗi (vd: tải file hỏng) khai báo trước bằng fixture `allowedConsoleErrors`.

```bash
# 1. Chạy backend với DB nhúng (repo dat-backend) — mỗi lần chạy là DB mới có dữ liệu mẫu
./mvnw spring-boot:test-run -Dspring-boot.run.arguments=--app.seed.demo-flash-sale=false
# 2. Lần đầu: tải trình duyệt Chromium cho Playwright (hoặc dùng Chrome có sẵn: E2E_CHANNEL=chrome)
npx playwright install chromium
# 3. Chạy test (tự bật `npm run dev` ở cổng 5173 nếu chưa chạy)
npm run test:e2e          # hoặc: npm run test:e2e:ui để xem từng bước
npx playwright show-report # xem báo cáo + trace khi có test lỗi
```

| Biến                                     | Mặc định                          | Ý nghĩa                                           |
| ---------------------------------------- | --------------------------------- | ------------------------------------------------- |
| `E2E_API_URL`                            | `http://localhost:8080/api`       | API backend (cũng truyền vào Vite `VITE_API_URL`) |
| `E2E_WEB_URL`                            | `http://localhost:5173`           | Địa chỉ frontend                                  |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | `admin@dat.vn` / `Admin12345`     | Tài khoản quản trị mẫu                            |
| `E2E_CHANNEL`                            | (trống = Chromium của Playwright) | vd `chrome`, `msedge`                             |

Test tự tạo khách hàng/đơn mới qua API mỗi lần chạy nên chạy lặp lại trên cùng một DB được. Dữ liệu dùng chung (sản phẩm mẫu,
mã `DATNEW15`, `DATVOUCHER30`…) lấy từ seeder của backend — đổi dữ liệu mẫu thì xem lại test.

Trên CI, workflow **E2E** nằm ở repo backend (`dat-backend/.github/workflows/e2e.yml`, vì repo đó private còn repo này public):
chạy khi backend push lên `main`, mỗi đêm 02:00 và chạy tay được (chọn nhánh frontend); khi lỗi có báo cáo Playwright + log
backend ở mục Artifacts.

## Các trang

| Đường dẫn                                                           | Trang                                                                                                                                                                                   | Yêu cầu             |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `/`                                                                 | Trang chủ                                                                                                                                                                               |                     |
| `/products`                                                         | Danh sách + bộ lọc nâng cao (nhiều danh mục, khoảng giá, đánh giá, còn hàng, giảm giá, hàng mới, phân loại; số sản phẩm từng lựa chọn), tìm kiếm, sắp xếp, phân trang — tất cả trên URL |                     |
| `/products/:slug`                                                   | Chi tiết, yêu thích, sản phẩm liên quan, đã xem gần đây, đánh giá kèm ảnh, thường mua cùng                                                                                              |                     |
| `/cart`                                                             | Giỏ hàng + gợi ý thường mua cùng                                                                                                                                                        |                     |
| `/vouchers`, `/vouchers?tab=wallet`                                 | Mã giảm giá đang có (lưu vào ví), ví voucher của tôi                                                                                                                                    | Ví: đăng nhập       |
| `/checkout`                                                         | Thanh toán (địa chỉ, COD/chuyển khoản, mã giảm giá, dùng điểm thưởng)                                                                                                                   | Backend + đăng nhập |
| `/orders`, `/orders/:code`                                          | Đơn hàng của tôi, chi tiết, huỷ đơn, mua lại (đơn đã giao / đã huỷ)                                                                                                                     | Backend + đăng nhập |
| `/account`                                                          | Hồ sơ, mật khẩu, hạng thành viên, điểm thưởng, sổ địa chỉ, Google, xác thực 2 lớp, giới thiệu bạn bè                                                                                    | Backend + đăng nhập |
| `/wishlist`                                                         | Sản phẩm yêu thích                                                                                                                                                                      | Backend + đăng nhập |
| `/notifications`                                                    | Thông báo (tất cả / chưa đọc, đánh dấu đã đọc), bật thông báo đẩy trên trình duyệt, bật / tắt nhắc giỏ hàng bỏ quên                                                                     | Backend + đăng nhập |
| `/policies/shipping`, `/policies/returns`                           | Chính sách vận chuyển, đổi trả                                                                                                                                                          |                     |
| `/login`, `/register`, `/forgot-password`, `/reset-password?token=` | Xác thực (`/register?ref=MÃ`: đăng ký qua link giới thiệu; tài khoản bật 2FA => thêm bước nhập mã)                                                                                      |                     |
| `/admin`                                                            | Tổng quan (nhân viên không có quyền Báo cáo => tự chuyển tới trang đầu tiên được vào)                                                                                                   | REPORTS             |
| `/admin/orders`                                                     | Quản lý đơn, đổi trạng thái, xuất Excel, in hoá đơn                                                                                                                                     | ORDERS              |
| `/admin/orders/:code/print`                                         | Hoá đơn để in (mở tab mới, tự bật hộp thoại in)                                                                                                                                         | ORDERS              |
| `/admin/products`, `/admin/categories`                              | Quản lý sản phẩm (tải nhiều ảnh, nhập / xuất Excel có xem trước), danh mục                                                                                                              | PRODUCTS            |
| `/admin/coupons`                                                    | Mã giảm giá                                                                                                                                                                             | PROMOTIONS          |
| `/admin/cart-reminders`                                             | Nhắc giỏ hàng bỏ quên: bật / tắt, sau bao lâu, mã giảm giá kèm theo, số giỏ được cứu                                                                                                    | PROMOTIONS          |
| `/admin/payments`                                                   | Giao dịch chuyển khoản nhận qua SePay                                                                                                                                                   | PAYMENTS            |
| `/admin/returns`                                                    | Duyệt yêu cầu đổi trả / hoàn tiền                                                                                                                                                       | RETURNS             |
| `/admin/bundles`                                                    | Ưu đãi mua kèm giảm giá: chọn 2–4 sản phẩm, giảm % hoặc số tiền mỗi bộ, lịch áp dụng, bật / tắt                                                                                         | PROMOTIONS          |
| `/admin/flash-sales`                                                | Tạo / sửa / kết thúc flash sale (khung giờ, % giảm, số suất từng sản phẩm)                                                                                                              | PROMOTIONS          |
| `/admin/questions`                                                  | Trả lời / sửa / xoá câu hỏi về sản phẩm                                                                                                                                                 | CONTENT             |
| `/admin/banners`                                                    | Banner trang chủ: ảnh desktop / mobile, chữ đè, link, lịch hiện, sắp xếp, lượt bấm; xem trước khi lưu                                                                                   | CONTENT             |
| `/admin/inventory`                                                  | Kho hàng: tồn kho + kiểm kê, phiếu nhập kho, lịch sử biến động kho                                                                                                                      | INVENTORY           |
| `/admin/reports`                                                    | Báo cáo: lãi gộp, sản phẩm & danh mục, khách hàng & kênh bán, tồn kho                                                                                                                   | REPORTS             |
| `/admin/users`                                                      | Người dùng, đổi quyền (khách hàng / nhân viên + vai trò / quản trị), tắt xác thực 2 lớp giúp người mất điện thoại                                                                       | Chỉ ADMIN           |
| `/admin/staff-roles`                                                | Vai trò nhân viên: tạo / sửa tập quyền                                                                                                                                                  | Chỉ ADMIN           |
| `/admin/audit-logs`                                                 | Nhật ký thao tác quản trị: lọc theo người, thao tác, ngày, đối tượng                                                                                                                    | Chỉ ADMIN           |

Cột cuối của các trang `/admin/*` là **quyền** cần có (đều cần backend + đăng nhập). Quản trị viên (`ADMIN`) vào được
tất cả; nhân viên (`STAFF`) chỉ thấy menu và trang thuộc quyền của vai trò được gán, trang khác hiện "Bạn không có quyền xem
trang này". Bảng quyền ↔ trang nằm ở `src/lib/admin-access.ts` (khớp phân quyền API ở backend — backend luôn tự kiểm tra lại);
`useAuth().can('ORDERS')` để ẩn/hiện từng nút. Thêm trang quản trị mới: thêm vào `ADMIN_SECTIONS` (mặc định chỉ ADMIN).

Giỏ hàng có 2 chế độ:

- Chưa đăng nhập (hoặc chưa có backend): lưu trong `localStorage`.
- Đã đăng nhập: lưu trên server. Lúc đăng nhập, giỏ của khách vãng lai được gộp vào giỏ server (`POST /cart/merge`).

## Cấu trúc thư mục

```
src/
├── main.tsx              # Entry
├── AppProviders.tsx      # antd theme/locale, react-query, LazyMotion, Auth, Cart
├── router.tsx            # Khai báo route (lazy-load trang phụ, guard đăng nhập/admin)
├── routes.ts             # Hằng ROUTES (/login, /products, /admin...) và SECTIONS (#featured...)
├── theme.ts              # Token antd (màu thương hiệu)
├── index.css             # Tailwind, màu brand-*, thứ tự cascade layer
├── layouts/              # MainLayout (header+footer), AuthLayout (2 cột), AdminLayout (sidebar)
├── pages/                # Trang khách hàng + pages/admin/ (trang quản trị)
├── components/
│   ├── layout/           # Header, Footer, LanguageSwitcher, SearchBox (gợi ý sản phẩm khi gõ), NotificationBell
│   ├── home/             # Các section trang chủ
│   ├── auth/             # Thành phần trang auth, nút Google, bước nhập mã 2FA + guards.tsx (RequireAuth, RequireApi, RequireAdmin)
│   ├── account/          # Sổ địa chỉ, cài đặt xác thực 2 lớp, thẻ giới thiệu bạn bè
│   ├── pwa/              # Thanh báo mất mạng, nút cài ứng dụng
│   ├── admin/            # Biểu đồ doanh thu, ô quản lý ảnh sản phẩm
│   ├── product/          # Gallery ảnh, nút yêu thích, hàng sản phẩm, đồng hồ / thanh suất flash sale, nút báo khi có hàng
│   ├── notifications/    # Danh sách thông báo (dùng chung chuông và trang Thông báo), bật / tắt thông báo đẩy
│   ├── review/           # Đánh giá sản phẩm, tải ảnh kèm đánh giá
│   ├── qa/               # Hỏi đáp sản phẩm (ProductQa)
│   ├── voucher/          # Thẻ voucher, chọn voucher khi thanh toán, nhãn hạng thành viên
│   ├── order/            # OrderStatusTag, OrderDetailView (dùng chung khách/admin)
│   └── ui/               # Logo, Carousel, ProductCard, ProductImage, FormField, LoadError...
├── contexts/             # AuthProvider, CartProvider + hook useAuth/useCart
├── hooks/                # useAddToCart, useWishlist, useAddresses, useCountdown, useNotifications, usePwa
├── services/             # Gọi API: auth, catalog, cart, orders, account, admin, reviews, wishlist, flashSales, notifications
├── schemas/auth.ts       # Quy tắc validate form (zod)
├── lib/                  # api client, react-query, lưu phiên, format, lỗi form, google.ts, recently-viewed.ts, seo.ts,
│                         # referral.ts (mã mời từ link), pwa.ts (service worker, sự kiện cài đặt)
├── i18n/locales/         # vi.ts (gốc), en.ts — toàn bộ nội dung chữ
├── data/mock.ts          # Sản phẩm/danh mục giả, dùng khi chưa có backend
└── types/                # Kiểu dữ liệu dùng chung (contract với backend)
```

## Kết nối backend

- Danh sách endpoint: xem `README.md` của `dat-backend` hoặc Swagger http://localhost:8080/swagger-ui.html.
- Lỗi từ backend có dạng `{ code, message, errors? }`. `ApiError` (`src/lib/api.ts`) giữ lại `code` và `fieldErrors`;
  lỗi theo từng trường được gắn thẳng vào ô nhập (`applyFieldErrors` cho react-hook-form, `applyAntdFieldErrors` cho antd Form).
- Token hết hạn hoặc bị thu hồi (401) → tự đăng xuất và báo "Phiên đăng nhập đã hết hạn".
- Đổi mật khẩu / "Đăng xuất thiết bị khác" trả về token mới → `replaceSession()` (AuthProvider) thay token, thiết bị này vẫn đăng nhập.
- Khi tải trang, thông tin người dùng (kể cả quyền ADMIN) được làm mới qua `GET /auth/me`.
- **Khi chưa có `VITE_API_URL`**: trang chủ, danh sách/chi tiết sản phẩm và giỏ hàng dùng dữ liệu giả; đăng nhập với
  email/mật khẩu bất kỳ đều thành công. Thanh toán, đơn hàng, tài khoản và quản trị hiện thông báo cần kết nối backend.

- **Ảnh tải lên** lưu trên backend với đường dẫn `/uploads/...`; `mediaUrl()` (`src/lib/api.ts`) ghép thành địa chỉ đầy đủ
  dựa trên `VITE_API_URL`. Link ảnh ngoài (`https://...`, vd ảnh trên Cloudinary khi backend đặt `CLOUDINARY_URL`) giữ nguyên.
- **Xuất Excel**: `apiDownload()` tải file kèm token rồi lưu với tên lấy từ header `Content-Disposition`.
- **Đã xem gần đây** lưu slug trong `localStorage` (`dat.recentlyViewed`, tối đa 12) — không cần đăng nhập.
- **Biến thể sản phẩm**: mỗi dòng giỏ xác định bởi `productId` + `variantId` (`cartLineKey()` trong `src/contexts/cart-context.ts`);
  giỏ của khách vãng lai (`dat.cart`) lưu kèm phân loại và được gộp lên server khi đăng nhập. Chọn phân loại ở trang chi tiết
  (`VariantPicker`); thẻ sản phẩm có phân loại dẫn tới trang chi tiết thay vì thêm thẳng vào giỏ. Quản trị nhập phân loại ở form
  sản phẩm (`ProductVariantsField`: nhập tên nhóm + giá trị rồi bấm "Tạo biến thể").
- **Đổi trả**: mục "Đổi trả" (`#returns`) ở trang chi tiết đơn đã giao (`src/components/returns/`); quản trị xử lý ở
  **Quản trị → Đổi trả** (menu hiện số yêu cầu chờ duyệt). Thời hạn đổi trả do backend quyết định (`RETURN_WINDOW_DAYS`).
- **Địa chỉ giao hàng**: chọn tỉnh/thành → phường/xã theo danh mục hành chính mới (`AddressLocationFields`, dữ liệu lấy từ
  `GET /locations/...` và giữ trong cache cả ngày; gõ không dấu vẫn tìm được) + ô số nhà, tên đường. Trang thanh toán gửi tỉnh/thành
  khi tính tiền nên phí ship cập nhật ngay khi đổi tỉnh (kèm nhãn Nội tỉnh / Nội miền / Liên miền). Địa chỉ cũ trong sổ (chưa có
  tỉnh/xã) có nhãn "Cần cập nhật" và phải chọn lại tỉnh/xã trước khi đặt hàng.
- **Ví voucher & hạng thành viên**: trang `/vouchers` (menu "Khuyến mãi") cho lưu mã vào ví (`useSaveVoucher`, chưa đăng
  nhập thì chuyển sang trang đăng nhập); tab "Ví của tôi" ghi rõ lý do mã chưa dùng được (`voucher-state.ts`). Ở trang thanh toán,
  "Chọn từ ví voucher" (`VoucherPicker`) đưa mã dùng được lên đầu, mã chưa đủ đơn tối thiểu báo "Mua thêm …". Hạng thành viên
  (`MemberTierCard` ở trang tài khoản) lấy từ `GET /account/tier`; quản trị đặt hạng tối thiểu và "cho lưu vào ví" ở form mã giảm giá.
- **Flash sale**: khối "Flash sale" trên trang chủ (`src/components/home/FlashSale.tsx`, ẩn khi không có chương trình) đếm ngược tới
  lúc kết thúc, hoặc tới lúc bắt đầu nếu chỉ có chương trình sắp diễn ra. Hết giờ thì tự tải lại sản phẩm và giỏ hàng để cập nhật giá.
  Giá sale do backend tính (`price` / `originalPrice` của sản phẩm đã là giá sale), giao diện chỉ hiển thị thêm nhãn, đồng hồ và
  thanh suất đã bán. Hết suất trong lúc thanh toán → backend báo `FLASH_SALE_CHANGED`, giỏ được tải lại với giá mới.
- **Mua kèm giảm giá**: khối "Mua kèm giá tốt" ở trang sản phẩm (`src/components/product/BundleDeals.tsx`) cho chọn phân loại rồi
  thêm cả bộ vào giỏ; giá bộ xem trước tính cùng công thức với backend. Số tiền giảm thật do backend tính trên giỏ hàng
  (`bundleDiscount`, `bundles` của giỏ / quote / đơn) và hiện trong `OrderTotals` + từng dòng giỏ hàng. Giỏ của khách chưa đăng nhập
  chưa có giảm (khối mua kèm ghi chú điều này); ngưỡng miễn phí ship ở giỏ hàng tính trên tiền hàng sau giảm.
- **Lọc sản phẩm** (`ProductsPage`, `ProductFilterPanel`, `src/lib/product-filters.ts`): bộ lọc đọc / ghi trên URL
  (`?category=a,b&minPrice=&maxPrice=&rating=&inStock=1&onSale=1&new=1&option=Tên:Giá trị`); sidebar trên desktop, ngăn
  kéo trên mobile, chip điều kiện đang lọc bấm × để bỏ. Mỗi thay đổi tính từ URL **mới nhất** (ref), vì React Router cập
  nhật URL bất đồng bộ — bấm nhanh nhiều lựa chọn vẫn cộng dồn đủ. Số bên cạnh lựa chọn lấy từ `/products/facets`.
- **Banner trang chủ** (`src/components/home/HomeBanners.tsx`): `HeroBanners` thay khối giới thiệu khi có banner
  `HERO` đang hiện (carousel Embla, tự chuyển 6 giây, dừng khi rê chuột / focus / bật “giảm chuyển động”),
  `MiddleBanners` dưới sản phẩm nổi bật. Bấm banner gửi lượt bấm bằng `fetch(..., { keepalive: true })`. Khung tỉ lệ
  dùng chung ở `src/lib/banners.ts`; form quản trị xem trước bằng chính `BannerSlide`, dựng ở độ rộng thật rồi thu nhỏ.
- **Thông báo**: chuông trên header (`NotificationBell`) hỏi số chưa đọc mỗi 60 giây và khi quay lại tab; bấm vào thông báo thì
  đánh dấu đã đọc rồi mở trang liên quan (đơn hàng, đổi trả, sản phẩm).
- **Thông báo đẩy (Web Push)**: công tắc ở đầu trang Thông báo (`PushSettings`) xin quyền, đăng ký service worker `public/sw.js`
  rồi gửi subscription cho backend (`src/lib/web-push.ts`, `src/services/push.ts`). `sw.js` hiện thông báo và khi bấm thì mở / chuyển
  sang tab đúng trang. Đăng xuất gỡ trình duyệt khỏi tài khoản trước khi xoá phiên. Cần HTTPS hoặc `localhost`; Chrome ẩn danh (kể cả
  Playwright) không hỗ trợ Push API nên E2E `web-push.spec.ts` giả lập `PushManager` và không bấm "Gửi thử" — phần mã hoá / gửi đã có
  test ở backend. Thử thật: mở http://localhost:5173/notifications trên Chrome thường, bật công tắc rồi bấm **Gửi thử**.
- **Hỏi đáp sản phẩm**: mục "Hỏi đáp" (`#qa`) ở trang chi tiết (`ProductQa`) chỉ hiện câu đã được trả lời; câu hỏi đang chờ của
  chính mình hiện riêng (xoá được). Quản trị trả lời ở **Quản trị → Hỏi đáp sản phẩm** (menu hiện số câu chờ trả lời); lần trả lời
  đầu tạo thông báo dẫn về `/products/:slug#qa` — trang tự cuộn tới mục này khi đã tải xong (`scrollIntoViewWhenSettled`).
- **Báo cáo** (`AdminReportsPage`, URL `?tab=products|customers|inventory&from=&to=&sort=&days=`): khoảng ngày đặt hàng
  (mặc định 30 ngày, có các mốc nhanh), mỗi chỉ số so với kỳ trước cùng độ dài (mũi tên + %, tỉ lệ huỷ / đổi trả tăng là xấu).
  Biểu đồ `ProfitChart`: cột doanh thu thuần + đường lãi gộp trên cùng 1 trục, có chú thích, tooltip, phím mũi tên và chế độ
  bảng; màu chuỗi cố định trong `src/lib/chart.ts` (`SERIES_COLORS`, cùng các hàm vẽ dùng chung với `RevenueChart`).
  Khi một phần doanh thu chưa có giá vốn, trang báo rõ tỉ lệ và lãi gộp chỉ tính trên phần có giá vốn. Cách tính: README backend → Báo cáo.
- **Kho hàng** (`AdminInventoryPage`, 3 tab giữ trên URL: `?tab=receipts&code=PN…`, `?tab=movements&productId=&type=&ref=`):
  tồn kho từng sản phẩm / phân loại kèm giá vốn và ngưỡng, lọc "sắp hết hàng" (menu hiện số đơn vị sắp hết); **kiểm kê** đặt tồn
  kho thực tế (bắt buộc lý do); **phiếu nhập** chọn nhiều sản phẩm, tự điền giá vốn hiện tại, tính tổng tiền ngay; **lịch sử kho**
  có link chứng từ sang đơn hàng / đổi trả / phiếu nhập. Ở form sản phẩm, ô tồn kho của sản phẩm / phân loại **đã lưu** bị khoá —
  tồn kho chỉ đổi qua trang Kho hàng (backend cũng bỏ qua giá trị này khi sửa); thêm ô "Ngưỡng sắp hết hàng".
  Ô nhập tiền dùng chung `MoneyInput` / `thousandsInput` (`src/lib/antd-form.ts`): xoá trắng thì là rỗng, không thành 0.
- **Báo khi có hàng**: sản phẩm (hoặc phân loại) hết hàng thay nút mua bằng `StockAlertButton`; ở trang chi tiết vẫn chọn được
  phân loại đã hết hàng (gạch ngang) để đăng ký. Khi có hàng lại, backend tạo thông báo trong chuông.

## Đăng nhập Google

1. Vào [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials), tạo **OAuth client ID**
   loại **Web application**.
2. Ở **Authorized JavaScript origins**, thêm địa chỉ frontend: `http://localhost:5173` (dev) và domain thật khi triển khai.
   Không cần "redirect URI" (nút Google dùng cửa sổ popup).
3. Đặt cùng một Client ID cho cả hai: `VITE_GOOGLE_CLIENT_ID` (file `.env` của frontend) và `GOOGLE_CLIENT_ID` (backend), rồi chạy lại cả hai.

Nút Google do chính Google vẽ (`src/components/auth/GoogleSignInButton.tsx`) và trả về một ID token; backend kiểm tra token
(`POST /auth/google`). Email đã có tài khoản DAT thì **không tự gộp**: người dùng đăng nhập bằng mật khẩu rồi bấm
"Liên kết Google" ở trang Tài khoản (xem README backend để biết lý do).

## Tuỳ chỉnh

- **Nội dung chữ**: `src/i18n/locales/vi.ts` và `en.ts` (TypeScript báo lỗi nếu en thiếu key).
- **Màu thương hiệu**: `--color-brand-*` trong `src/index.css` và `BRAND_COLOR` trong `src/theme.ts`.
- **Sản phẩm/danh mục**: quản lý ở trang `/admin/products`, `/admin/categories`. Có ảnh thật thì điền "URL ảnh".
- **SEO**: giá trị mặc định (`<title>`, `description`, `og:*`) trong `index.html`; từng trang tự đặt — xem mục SEO bên dưới.

## SEO

- **Thẻ từng trang**: `<Seo>` (`src/components/seo/Seo.tsx`) đặt title (`… | DAT`), description, canonical, `og:*`; rời trang
  thì trả về giá trị của `index.html`. Mỗi trang chỉ đặt 1 `<Seo>`. Trang chủ, danh sách sản phẩm, chi tiết, chính sách, voucher
  tự đặt; trang riêng tư (giỏ hàng, thanh toán, đơn hàng, tài khoản, yêu thích, thông báo) đặt ở `MainLayout`, trang đăng nhập /
  đăng ký ở `AuthLayout`, quản trị ở `AdminLayout` — các trang này và trang 404 gắn `noindex`.
- **Danh sách sản phẩm**: chỉ trang "tất cả" và trang 1 danh mục được lập chỉ mục (canonical `/products?category=…`); tìm kiếm,
  lọc thêm, sắp xếp => `noindex` để tránh hàng nghìn URL trùng nội dung.
- **JSON-LD**: `Product` (giá VND, còn hàng, điểm đánh giá; nhiều phân loại => `AggregateOffer`) + `BreadcrumbList` ở trang chi
  tiết (`ProductSeo.tsx`), `WebSite` (ô tìm kiếm) + `Organization` ở trang chủ. Kiểm tra bằng Rich Results Test của Google.
- **robots.txt** sinh khi build / chạy dev (`vite.config.ts`): chặn trang riêng tư và khai báo
  `Sitemap: ${VITE_API_URL}/seo/sitemap.xml` (sitemap do backend tạo — xem README backend).
- **Chia sẻ lên Facebook / Zalo**: crawler của các mạng này không chạy JavaScript nên không đọc được thẻ do React đặt. Nút **Chia sẻ**
  ở trang sản phẩm dùng link `${VITE_API_URL}/share/products/:slug` — trang của backend có sẵn ảnh, tên, giá rồi chuyển ngay sang
  trang sản phẩm. Điện thoại có bảng chia sẻ thì mở bảng chia sẻ, máy tính thì sao chép link.
- Khi deploy: đặt `VITE_SITE_URL` (frontend) và `FRONTEND_URL` (backend) cùng là địa chỉ thật của cửa hàng.

## Xác thực 2 lớp

- Bật ở **Tài khoản → Xác thực 2 lớp**: quét mã QR bằng Google Authenticator / Microsoft Authenticator…, nhập mã 6 số đầu tiên,
  lưu 8 mã khôi phục (chỉ hiện 1 lần). Tắt / tạo lại mã khôi phục cần nhập mã.
- Đăng nhập (mật khẩu hoặc Google) của tài khoản đã bật => backend trả `twoFactor.challengeToken` thay vì token; `AuthLayout` hiện
  `TwoFactorStep` để nhập mã 6 số hoặc mã khôi phục (hạn 5 phút).
- Trang quản trị nhắc nhân viên chưa bật 2FA; quản trị viên tắt giúp người mất điện thoại ở `/admin/users`.

## Giới thiệu bạn bè

- Thẻ **Giới thiệu bạn bè** ở trang Tài khoản: mã của tôi, link `${VITE_SITE_URL}/register?ref=MÃ` (sao chép / chia sẻ), số bạn đã
  đăng ký / đã mua, điểm đã nhận, danh sách bạn (tên đã che). Backend tắt chương trình => thẻ tự ẩn.
- Mở link giới thiệu: mã được nhớ trong `localStorage` (`dat.referralCode`) tới khi đăng ký xong, kể cả khi khách xem trang khác
  trước; trang đăng ký hiện tên người mời + số điểm thưởng. Mã sai thì đăng ký như thường.
- Điểm thưởng, giới hạn mỗi tháng cấu hình ở backend (`REFERRAL_*` — xem README backend).

## PWA (cài lên màn hình chính)

- `public/manifest.webmanifest` + icon trong `public/icons/` (192, 512, maskable, apple-touch-icon) => Chrome / Edge cho cài cửa
  hàng thành ứng dụng; nút **Cài ứng dụng DAT** ở chân trang chỉ hiện khi trình duyệt cho phép cài. iOS: Safari → Chia sẻ → Thêm
  vào MH chính.
- `public/sw.js` (dùng chung với thông báo đẩy): bản build tự đăng ký service worker (`src/lib/pwa.ts`). Khi cài, service worker
  lưu sẵn khung ứng dụng + toàn bộ JS/CSS (trừ trang quản trị) — danh sách do plugin `dat-sw-precache` trong `vite.config.ts`
  điền vào `dist/sw.js`. Mở trang: ưu tiên mạng, mất mạng thì dùng bản đã lưu; chưa có bản nào thì hiện `public/offline.html`.
- API không bao giờ được cache. Mất mạng => thanh **Bạn đang offline** ở đáy màn hình; có mạng lại thì dữ liệu tự tải lại.
- `npm run dev` không đăng ký service worker (tránh cache lẫn với HMR) — thử PWA bằng `npm run build && npm run preview`.
  Service worker và cài đặt chỉ chạy trên `https://` hoặc `localhost`.
- Deploy: `sw.js` và `index.html` nên trả `Cache-Control: no-cache` để người dùng nhận bản mới ngay; file trong `assets/` có hash nên
  cache lâu dài được.

## Lưu ý khi viết CSS

Antd được đưa vào `@layer antd`, đặt **trước** `utilities` của Tailwind, nên class Tailwind
gắn lên component antd (vd. `<Button className="bg-white">`) sẽ ghi đè được style mặc định.

**Không** viết CSS global ngoài `@layer` (vd. `* { margin: 0; padding: 0 }`): style không thuộc
layer nào luôn thắng mọi layer và sẽ vô hiệu hoá các class `p-*`, `m-*`... của Tailwind.

Một số chỗ antd đặt style ngầm cần nhớ:

- Thẻ `<a>`/`<Link>` mặc định có màu link của antd → link trong văn bản thường cần class màu (vd. `text-inherit`).
- `Radio.Group` đặt `font-size: 0` → nội dung tự vẽ bên trong cần đặt lại cỡ chữ (vd. `text-base`).
