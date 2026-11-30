/** Đường dẫn các trang — dùng hằng này thay vì gõ chuỗi trực tiếp */
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
} as const;

/** Id của các section trên trang chủ (dùng cho link dạng /#featured) */
export const SECTIONS = {
  categories: 'categories',
  featured: 'featured',
  deals: 'deals',
  faq: 'faq',
} as const;
