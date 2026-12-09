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
```

rồi chạy lại `npm run dev`.

## Các trang

| Đường dẫn                                                           | Trang                                                                 | Yêu cầu               |
| ------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------- |
| `/`                                                                 | Trang chủ                                                             |                       |
| `/products`                                                         | Danh sách, lọc danh mục, tìm kiếm, sắp xếp, phân trang (giữ trên URL) |                       |
| `/products/:slug`                                                   | Chi tiết sản phẩm                                                     |                       |
| `/cart`                                                             | Giỏ hàng                                                              |                       |
| `/checkout`                                                         | Thanh toán (địa chỉ, COD/chuyển khoản, mã giảm giá)                   | Backend + đăng nhập   |
| `/orders`, `/orders/:code`                                          | Đơn hàng của tôi, chi tiết, huỷ đơn                                   | Backend + đăng nhập   |
| `/account`                                                          | Sửa hồ sơ, đổi mật khẩu                                               | Backend + đăng nhập   |
| `/login`, `/register`, `/forgot-password`, `/reset-password?token=` | Xác thực                                                              |                       |
| `/admin`                                                            | Tổng quan                                                             | Backend + quyền ADMIN |
| `/admin/orders`                                                     | Quản lý đơn, đổi trạng thái                                           | Backend + quyền ADMIN |
| `/admin/products`, `/admin/categories`, `/admin/users`              | Quản lý sản phẩm, danh mục, phân quyền                                | Backend + quyền ADMIN |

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
│   ├── layout/           # Header, Footer, LanguageSwitcher
│   ├── home/             # Các section trang chủ
│   ├── auth/             # Thành phần trang auth + guards.tsx (RequireAuth, RequireApi, RequireAdmin)
│   ├── order/            # OrderStatusTag, OrderDetailView (dùng chung khách/admin)
│   └── ui/               # Logo, Carousel, ProductCard, ProductImage, FormField, LoadError...
├── contexts/             # AuthProvider, CartProvider + hook useAuth/useCart
├── hooks/                # useAddToCart...
├── services/             # Gọi API: auth, catalog, cart, orders, account, admin
├── schemas/auth.ts       # Quy tắc validate form (zod)
├── lib/                  # api client, react-query, lưu phiên, format, lỗi form
├── i18n/locales/         # vi.ts (gốc), en.ts — toàn bộ nội dung chữ
├── data/mock.ts          # Sản phẩm/danh mục giả, dùng khi chưa có backend
└── types/                # Kiểu dữ liệu dùng chung (contract với backend)
```

## Kết nối backend

- Danh sách endpoint: xem `README.md` của `dat-backend` hoặc Swagger http://localhost:8080/swagger-ui.html.
- Lỗi từ backend có dạng `{ code, message, errors? }`. `ApiError` (`src/lib/api.ts`) giữ lại `code` và `fieldErrors`;
  lỗi theo từng trường được gắn thẳng vào ô nhập (`applyFieldErrors` cho react-hook-form, `applyAntdFieldErrors` cho antd Form).
- Token hết hạn (401) → tự đăng xuất và báo "Phiên đăng nhập đã hết hạn".
- Khi tải trang, thông tin người dùng (kể cả quyền ADMIN) được làm mới qua `GET /auth/me`.
- **Khi chưa có `VITE_API_URL`**: trang chủ, danh sách/chi tiết sản phẩm và giỏ hàng dùng dữ liệu giả; đăng nhập với
  email/mật khẩu bất kỳ đều thành công. Thanh toán, đơn hàng, tài khoản và quản trị hiện thông báo cần kết nối backend.

## Tuỳ chỉnh

- **Nội dung chữ**: `src/i18n/locales/vi.ts` và `en.ts` (TypeScript báo lỗi nếu en thiếu key).
- **Màu thương hiệu**: `--color-brand-*` trong `src/index.css` và `BRAND_COLOR` trong `src/theme.ts`.
- **Sản phẩm/danh mục**: quản lý ở trang `/admin/products`, `/admin/categories`. Có ảnh thật thì điền "URL ảnh".
- **SEO**: `<title>`, `description`, `og:*` trong `index.html`.

## Lưu ý khi viết CSS

Antd được đưa vào `@layer antd`, đặt **trước** `utilities` của Tailwind, nên class Tailwind
gắn lên component antd (vd. `<Button className="bg-white">`) sẽ ghi đè được style mặc định.

**Không** viết CSS global ngoài `@layer` (vd. `* { margin: 0; padding: 0 }`): style không thuộc
layer nào luôn thắng mọi layer và sẽ vô hiệu hoá các class `p-*`, `m-*`... của Tailwind.

Một số chỗ antd đặt style ngầm cần nhớ:

- Thẻ `<a>`/`<Link>` mặc định có màu link của antd → link trong văn bản thường cần class màu (vd. `text-inherit`).
- `Radio.Group` đặt `font-size: 0` → nội dung tự vẽ bên trong cần đặt lại cỡ chữ (vd. `text-base`).
