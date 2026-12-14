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
  /** Điểm trung bình 1–5 từ đánh giá của người mua; 0 khi chưa có đánh giá */
  rating: number;
  /** Số đánh giá (dữ liệu mock không có) */
  reviewCount?: number;
  soldCount: number;
  /** URL ảnh sản phẩm. Khi chưa có sẽ hiển thị `placeholder` */
  imageUrl?: string | null;
  placeholder: string;
  isNew?: boolean;
};

export type ProductDetail = Omit<Product, 'categoryId'> & {
  description?: string | null;
  /** Tất cả ảnh theo thứ tự (ảnh đầu tiên = imageUrl). Dữ liệu mock không có */
  images?: string[];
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
  /** false: tài khoản tạo bằng Google, chưa đặt mật khẩu (đổi mật khẩu không cần mật khẩu cũ) */
  hasPassword?: boolean;
  /** Đã liên kết tài khoản Google */
  googleLinked?: boolean;
  /** Số điểm thưởng hiện có */
  points?: number;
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
/** currentPassword bỏ trống khi tài khoản (Google) chưa có mật khẩu */
export type ChangePasswordPayload = { currentPassword?: string; newPassword: string };

/** Một địa chỉ trong sổ địa chỉ giao hàng */
export type Address = {
  id: string;
  recipientName: string;
  phone: string;
  address: string;
  isDefault: boolean;
};

export type AddressPayload = Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean };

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

export type OrderActorType = 'CUSTOMER' | 'ADMIN' | 'SYSTEM';

/** Một mốc trong lịch sử trạng thái đơn */
export type OrderStatusEvent = {
  status: OrderStatus;
  note?: string | null;
  actorType: OrderActorType;
  /** Tên người thao tác — chỉ có ở trang quản trị */
  actorName?: string | null;
  at: string;
};

export type Order = {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  shipping: { recipientName: string; phone: string; address: string; note?: string | null };
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  /** Điểm thưởng đã dùng và số tiền được giảm nhờ đó */
  pointsUsed?: number;
  pointsDiscount?: number;
  total: number;
  couponCode?: string | null;
  /** Điểm đã được cộng (đơn đã giao) */
  pointsEarned?: number;
  /** Điểm sẽ được cộng khi đơn giao thành công */
  pointsToEarn?: number;
  cancelReason?: string | null;
  customer: CustomerRef;
  bankTransfer?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    transferContent: string;
    /** Nội dung mã QR VietQR — chỉ có khi đơn đang chờ xác nhận */
    qrPayload?: string | null;
    /** Cửa hàng tự xác nhận đơn khi nhận được tiền (không cần chờ quản trị viên kiểm tra) */
    autoConfirm?: boolean;
    /** Hạn thanh toán: quá hạn chưa nhận được tiền thì đơn tự huỷ. Chỉ có khi đơn đang chờ xác nhận */
    payBefore?: string | null;
  } | null;
  history: OrderStatusEvent[];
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
  pointsUsed: number;
  pointsDiscount: number;
  /** Số điểm hiện có */
  pointsBalance: number;
  /** Số điểm tối đa dùng được cho đơn này */
  pointsRedeemable: number;
  /** 1 điểm = bao nhiêu đồng */
  pointValue: number;
  /** Số điểm được cộng khi đơn giao thành công */
  pointsToEarn: number;
};

export type PlaceOrderPayload = {
  recipientName: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  /** Dùng điểm thưởng để giảm tiền */
  usePoints?: boolean;
  /** Lưu người nhận + địa chỉ vào sổ địa chỉ */
  saveAddress?: boolean;
};

export type PointTransaction = {
  id: string;
  type: 'EARN' | 'REDEEM' | 'REFUND';
  /** > 0: cộng, < 0: trừ */
  points: number;
  balanceAfter: number;
  orderCode?: string | null;
  createdAt: string;
};

export type PointsInfo = {
  enabled: boolean;
  balance: number;
  /** 1 điểm = bao nhiêu đồng */
  pointValue: number;
  /** Mỗi bao nhiêu đồng tiền hàng được 1 điểm */
  earnPer: number;
  maxRedeemPercent: number;
  history: Page<PointTransaction>;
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
  /** Tất cả ảnh theo thứ tự, ảnh đầu tiên là ảnh chính */
  images: string[];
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
  /** Ảnh theo thứ tự hiển thị (tối đa 8), ảnh đầu tiên là ảnh chính */
  images: string[];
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

export type RevenueGroupBy = 'DAY' | 'MONTH';

export type RevenuePoint = {
  /** Ngày đầu kỳ, yyyy-MM-dd (theo tháng => ngày 01) */
  period: string;
  /** Tổng tiền đơn đã giao */
  revenue: number;
  /** Số đơn đặt (không tính đơn huỷ) */
  orders: number;
};

export type RevenueReport = {
  groupBy: RevenueGroupBy;
  from: string;
  to: string;
  totalRevenue: number;
  totalOrders: number;
  points: RevenuePoint[];
};

export type DiscountType = 'PERCENT' | 'FIXED';
export type CouponStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'EXHAUSTED' | 'DISABLED';

export type AdminCoupon = {
  id: string;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  /** PERCENT: 1–100; FIXED: số tiền (VND) */
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  firstOrderOnly: boolean;
  oncePerUser: boolean;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
  status: CouponStatus;
  createdAt: string;
  updatedAt: string;
};

export type AdminCouponPayload = {
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount?: number | null;
  firstOrderOnly: boolean;
  oncePerUser: boolean;
  usageLimit?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
};

// ------------------------------------------------------------------ Đánh giá

export type Review = {
  id: string;
  rating: number;
  comment?: string | null;
  /** Ảnh khách chụp kèm đánh giá */
  images?: string[];
  authorName: string;
  createdAt: string;
  updatedAt: string;
};

export type ProductReviews = {
  summary: {
    average: number;
    count: number;
    /** Số đánh giá theo số sao: { "5": 12, ..., "1": 0 } */
    distribution: Record<string, number>;
  };
  reviews: Page<Review>;
};

export type MyReview = {
  /** Đã nhận hàng (đơn đã giao có sản phẩm này) hoặc đã từng đánh giá */
  canReview: boolean;
  review: Review | null;
};

export type ReviewPayload = { rating: number; comment?: string; images?: string[] };

// ------------------------------------------------------------------ Đối soát chuyển khoản

/** Kết quả đối chiếu khoản tiền vào với đơn hàng */
export type PaymentResult = 'CONFIRMED' | 'ORDER_NOT_FOUND' | 'UNDERPAID' | 'NOT_APPLICABLE';

export type PaymentTransaction = {
  id: string;
  provider: string;
  providerTxnId: string;
  amount: number;
  content?: string | null;
  referenceCode?: string | null;
  gateway?: string | null;
  transferredAt?: string | null;
  orderCode?: string | null;
  result: PaymentResult;
  note?: string | null;
  receivedAt: string;
};

export type PaymentSettings = { autoConfirm: boolean; webhookPath: string };
