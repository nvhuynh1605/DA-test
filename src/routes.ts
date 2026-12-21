/** Đường dẫn các trang — dùng hằng này thay vì gõ chuỗi trực tiếp */
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  products: '/products',
  product: (slug: string) => `/products/${encodeURIComponent(slug)}`,
  cart: '/cart',
  checkout: '/checkout',
  orders: '/orders',
  order: (code: string) => `/orders/${encodeURIComponent(code)}`,
  account: '/account',
  wishlist: '/wishlist',
  notifications: '/notifications',
  vouchers: '/vouchers',
  shippingPolicy: '/policies/shipping',
  returnPolicy: '/policies/returns',
  admin: '/admin',
  adminProducts: '/admin/products',
  adminCategories: '/admin/categories',
  adminOrders: '/admin/orders',
  adminUsers: '/admin/users',
  adminCoupons: '/admin/coupons',
  adminPayments: '/admin/payments',
  adminReturns: '/admin/returns',
  adminFlashSales: '/admin/flash-sales',
  adminBundles: '/admin/bundles',
  adminCartReminders: '/admin/cart-reminders',
  adminQuestions: '/admin/questions',
  adminBanners: '/admin/banners',
  adminInventory: '/admin/inventory',
  adminReports: '/admin/reports',
  adminStaffRoles: '/admin/staff-roles',
  adminAuditLogs: '/admin/audit-logs',
  adminOrderPrint: (code: string) => `/admin/orders/${encodeURIComponent(code)}/print`,
} as const;

/** /products?category=thoi-trang */
export const productsByCategory = (slug: string) => `${ROUTES.products}?category=${encodeURIComponent(slug)}`;

/** Id của các section trên trang chủ (dùng cho link dạng /#featured) */
export const SECTIONS = {
  categories: 'categories',
  featured: 'featured',
  flashSale: 'flash-sale',
  deals: 'deals',
  faq: 'faq',
} as const;
