/**
 * Kiểu dữ liệu dùng chung — khớp với JSON backend trả về (dat-backend).
 * id luôn là chuỗi.
 */

// ------------------------------------------------------------------ Catalog

export type Category = {
  id: string;
  slug: string;
  name: string;
  /** Emoji tạm thời — thay bằng URL ảnh khi có */
  icon: string;
  productCount: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  /** Giá bán (VND) */
  price: number;
  /** Giá gốc trước giảm (VND) */
  originalPrice?: number | null;
  rating: number;
  soldCount: number;
  /** URL ảnh sản phẩm. Khi chưa có sẽ hiển thị `placeholder` */
  imageUrl?: string | null;
  placeholder: string;
  isNew?: boolean;
};

export type ProductDetail = Omit<Product, 'categoryId'> & {
  description?: string | null;
  stock: number;
  category: { id: string; slug: string; name: string };
};

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'rating';

export type ProductSearchParams = {
  category?: string;
  q?: string;
  sort?: ProductSort;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  size?: number;
};

/** Kết quả phân trang (page bắt đầu từ 1) */
export type Page<T> = {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

// ------------------------------------------------------------------ Auth / tài khoản

export type Role = 'USER' | 'ADMIN';

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role?: Role;
};

export type LoginPayload = {
  email: string;
  password: string;
  remember: boolean;
};

export type RegisterPayload = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
};

export type UpdateProfilePayload = { fullName: string; phone: string };
export type ChangePasswordPayload = { currentPassword: string; newPassword: string };

// ------------------------------------------------------------------ Giỏ hàng

export type CartLine = {
  product: Product;
  quantity: number;
  /** Tồn kho hiện tại (chỉ có khi giỏ hàng lưu trên server) */
  stock?: number;
  /** false: sản phẩm ngừng bán / không đủ hàng => không thanh toán được */
  available: boolean;
  lineTotal: number;
};

export type Cart = {
  items: CartLine[];
  totalQuantity: number;
  /** Chỉ tính các dòng còn mua được */
  subtotal: number;
};

// ------------------------------------------------------------------ Đơn hàng

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'COD' | 'BANK_TRANSFER';

export type OrderItem = {
  productId: string | null;
  productSlug: string;
  productName: string;
  imageUrl?: string | null;
  placeholder?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type CustomerRef = { id: string; fullName: string; email: string };

export type Order = {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  shipping: { recipientName: string; phone: string; address: string; note?: string | null };
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  couponCode?: string | null;
  cancelReason?: string | null;
  customer: CustomerRef;
  bankTransfer?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    transferContent: string;
  } | null;
  /** Khách tự huỷ được (chỉ khi đang chờ xác nhận) */
  cancellable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type OrderSummary = {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  total: number;
  itemCount: number;
  previewItems: OrderItem[];
  recipientName: string;
  phone: string;
  customer: CustomerRef;
  createdAt: string;
};

export type Quote = {
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  couponCode?: string | null;
  freeShippingThreshold: number;
};

export type PlaceOrderPayload = {
  recipientName: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
};

// ------------------------------------------------------------------ Quản trị

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  categoryId: string;
  categoryName: string;
  price: number;
  originalPrice?: number | null;
  rating: number;
  soldCount: number;
  stock: number;
  imageUrl?: string | null;
  placeholder?: string | null;
  isNew: boolean;
  featured: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminProductPayload = {
  name: string;
  slug?: string;
  description?: string;
  categoryId: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  imageUrl?: string;
  placeholder?: string;
  isNew: boolean;
  featured: boolean;
  active: boolean;
};

export type AdminProductSearchParams = {
  q?: string;
  categoryId?: string;
  active?: boolean;
  sort?: ProductSort;
  page?: number;
  size?: number;
};

export type AdminCategory = {
  id: string;
  slug: string;
  name: string;
  icon?: string | null;
  sortOrder: number;
  /** Tính cả sản phẩm đang ẩn */
  productCount: number;
};

export type AdminCategoryPayload = { name: string; slug?: string; icon?: string; sortOrder?: number };

export type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: Role;
  createdAt: string;
};

export type AdminStats = {
  /** Tổng tiền các đơn đã giao */
  revenue: number;
  totalOrders: number;
  ordersByStatus: Record<OrderStatus, number>;
  activeProducts: number;
  totalUsers: number;
  lowStock: { id: string; name: string; placeholder?: string | null; stock: number }[];
  recentOrders: OrderSummary[];
};
