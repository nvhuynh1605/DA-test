# DAT – Website bán hàng (Frontend)

## Stack

| Mục đích        | Thư viện                                      |
| --------------- | --------------------------------------------- |
| Framework       | React 19 + TypeScript + Vite 8                |
| UI              | Ant Design 6 + Tailwind CSS v4                |
| Routing         | React Router 7 (các trang phụ được lazy-load) |
| Form & validate | react-hook-form + zod (`@hookform/resolvers`) |
| Đa ngôn ngữ     | i18next + react-i18next (vi mặc định, en)     |
| Animation       | motion (dùng `LazyMotion` + `m` cho nhẹ)      |
| Carousel        | embla-carousel-react                          |
| Gộp className   | clsx + tailwind-merge (hàm `cn()`)            |
| Lint / format   | oxlint + prettier (tự sắp xếp class Tailwind) |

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

## Cấu trúc thư mục

```
src/
├── main.tsx              # Entry
├── AppProviders.tsx      # antd theme/locale, LazyMotion, Auth, Cart
├── router.tsx            # Khai báo route (lazy-load trang phụ)
├── routes.ts             # Hằng ROUTES (/login...) và SECTIONS (#featured...)
├── theme.ts              # Token antd (màu thương hiệu)
├── index.css             # Tailwind, màu brand-*, thứ tự cascade layer
├── layouts/              # MainLayout (header+footer), AuthLayout (2 cột)
├── pages/                # HomePage, LoginPage, RegisterPage, ForgotPasswordPage, NotFoundPage
├── components/
│   ├── layout/           # Header, Footer, LanguageSwitcher
│   ├── home/             # Các section trang chủ
│   ├── auth/             # Thành phần dùng chung cho trang auth
│   └── ui/               # Logo, Carousel, ProductCard, Reveal, FormField, SectionHeading
├── contexts/             # AuthProvider, CartProvider + hook useAuth/useCart
├── services/auth.ts      # Gọi API đăng nhập/đăng ký (mock khi chưa có backend)
├── schemas/auth.ts       # Quy tắc validate form (zod)
├── lib/                  # api client, lưu phiên, format giá, cn()
├── i18n/locales/         # vi.ts (gốc), en.ts — toàn bộ nội dung chữ
├── data/mock.ts          # Sản phẩm/danh mục giả (thay bằng API)
└── types/                # Kiểu dữ liệu dùng chung (contract với backend)
```

## Kết nối backend

1. Copy `.env.example` thành `.env`, điền `VITE_API_URL=https://api.your-domain.com`.
2. Kiểm tra endpoint trong `src/services/auth.ts` cho khớp backend:

| Method | Endpoint                | Body                                   | Response       |
| ------ | ----------------------- | -------------------------------------- | -------------- |
| POST   | `/auth/login`           | `{ email, password, remember }`        | `AuthResponse` |
| POST   | `/auth/register`        | `{ fullName, email, phone, password }` | `AuthResponse` |
| POST   | `/auth/forgot-password` | `{ email }`                            | 204            |
| POST   | `/newsletter`           | `{ email }`                            | 204            |

- `AuthResponse = { user: { id, fullName, email, phone?, avatarUrl? }, accessToken }` (xem `src/types`).
- Lỗi: trả status 4xx/5xx kèm `{ "message": "..." }` — frontend sẽ hiển thị message này.
- Số điện thoại gửi lên đã được chuẩn hoá (bỏ dấu cách/chấm), vd `0912345678`.
- Khi chưa có `VITE_API_URL`, mọi request dùng dữ liệu giả: đăng nhập với email/mật khẩu bất kỳ đều thành công.

## Tuỳ chỉnh

- **Nội dung chữ**: `src/i18n/locales/vi.ts` và `en.ts` (TypeScript báo lỗi nếu en thiếu key).
- **Màu thương hiệu**: `--color-brand-*` trong `src/index.css` và `BRAND_COLOR` trong `src/theme.ts`.
- **Sản phẩm/danh mục**: `src/data/mock.ts` (tạm thời). Có ảnh thật thì điền `imageUrl`.
- **SEO**: `<title>`, `description`, `og:*` trong `index.html`.

## Lưu ý khi viết CSS

Antd được đưa vào `@layer antd`, đặt **trước** `utilities` của Tailwind, nên class Tailwind
gắn lên component antd (vd. `<Button className="bg-white">`) sẽ ghi đè được style mặc định.

**Không** viết CSS global ngoài `@layer` (vd. `* { margin: 0; padding: 0 }`): style không thuộc
layer nào luôn thắng mọi layer và sẽ vô hiệu hoá các class `p-*`, `m-*`... của Tailwind.
