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
  /** Có biến thể (màu, size...) => phải chọn phân loại ở trang chi tiết trước khi thêm vào giỏ */
  hasVariants?: boolean;
  /** Flash sale đang diễn ra — `price` đã là giá flash sale (trừ khi hết suất) */
  flashSale?: FlashSaleInfo | null;
};

/** Flash sale đang áp dụng cho 1 sản phẩm */
export type FlashSaleInfo = {
  discountPercent: number;
  endsAt: string;
  /** Tổng số suất (mọi phân loại); null = không giới hạn */
  quantityLimit?: number | null;
  sold: number;
  /** Hết suất => sản phẩm bán giá thường */
  soldOut: boolean;
};

export type FlashSaleStatus = 'UPCOMING' | 'ACTIVE' | 'ENDED';

export type FlashSaleItem = {
  /** Đang diễn ra: giá đã giảm (trừ khi hết suất); sắp diễn ra: giá thường */
  product: Product;
  discountPercent: number;
  /** Giá flash sale (sản phẩm có phân loại: từ giá này) */
  salePrice: number;
  quantityLimit?: number | null;
  sold: number;
};

export type FlashSale = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: FlashSaleStatus;
  items: FlashSaleItem[];
};

export type CurrentFlashSales = {
  /** Đang diễn ra, sắp kết thúc trước */
  active: FlashSale[];
  /** Sắp diễn ra gần nhất */
  upcoming: FlashSale | null;
};

/** Một biến thể sản phẩm với giá + tồn kho riêng */
export type ProductVariant = {
  id: string;
  /** Giá trị thuộc tính theo thứ tự `ProductDetail.options`, vd: ["Đỏ", "M"] */
  options: string[];
  /** "Đỏ / M" */
  name: string;
  price: number;
  originalPrice?: number | null;
  stock: number;
  imageUrl?: string | null;
};

export type ProductDetail = Omit<Product, 'categoryId'> & {
  description?: string | null;
  /** Tất cả ảnh theo thứ tự (ảnh đầu tiên = imageUrl). Dữ liệu mock không có */
  images?: string[];
  stock: number;
  category: { id: string; slug: string; name: string };
  /** Tên thuộc tính biến thể, vd: ["Màu sắc", "Kích cỡ"]; rỗng = không có biến thể */
  options?: string[];
  variants?: ProductVariant[];
};

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'rating';

export type ProductSearchParams = ProductFilterParams & {
  sort?: ProductSort;
  page?: number;
  size?: number;
};

/** Điều kiện lọc sản phẩm (cùng tham số cho danh sách và đếm facet) */
export type ProductFilterParams = {
  /** Slug danh mục, nhiều danh mục cách nhau dấu phẩy */
  category?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  /** Đánh giá từ N sao */
  rating?: number;
  inStock?: boolean;
  onSale?: boolean;
  newArrival?: boolean;
  /** Phân loại "Tên:Giá trị", vd: "Màu sắc:Đen" */
  option?: string[];
};

/** Số sản phẩm theo từng lựa chọn lọc (mỗi nhóm bỏ điều kiện của chính nó) */
export type ProductFacets = {
  total: number;
  categories: { slug: string; name: string; icon: string; count: number }[];
  /** Giá thấp / cao nhất (bỏ điều kiện giá); null khi không có sản phẩm */
  price: { min: number; max: number } | null;
  ratings: { min: number; count: number }[];
  inStock: number;
  onSale: number;
  newArrival: number;
  options: { name: string; values: { value: string; count: number }[] }[];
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

export type Role = 'USER' | 'STAFF' | 'ADMIN';

/** Quyền quản trị của nhân viên (ADMIN có tất cả) — khớp enum Permission ở backend */
export const PERMISSIONS = [
  'PRODUCTS',
  'INVENTORY',
  'ORDERS',
  'RETURNS',
  'PAYMENTS',
  'PROMOTIONS',
  'CONTENT',
  'REPORTS',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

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
  /** Tên vai trò nhân viên (role = STAFF) */
  staffRoleName?: string | null;
  /** Quyền quản trị: ADMIN có tất cả, STAFF theo vai trò — chỉ để ẩn/hiện giao diện, backend luôn kiểm tra lại */
  permissions?: Permission[];
  /** Nhận lời nhắc khi để quên giỏ hàng */
  cartReminders?: boolean;
  /** Đã bật xác thực 2 lớp */
  twoFactorEnabled?: boolean;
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
  /** Mã giới thiệu của người mời (mã sai => backend bỏ qua) */
  referralCode?: string | null;
};

export type AuthResponse = {
  user: User;
  accessToken: string;
  /** Tài khoản bật xác thực 2 lớp: chưa có user / token — gửi mã kèm challengeToken tới /auth/login/2fa */
  twoFactor?: TwoFactorChallenge | null;
};

export type TwoFactorChallenge = { challengeToken: string; expiresIn: number };

export type TwoFactorStatus = { enabled: boolean; enabledAt: string | null; recoveryCodesLeft: number };

export type UpdateProfilePayload = { fullName: string; phone: string };
/** currentPassword bỏ trống khi tài khoản (Google) chưa có mật khẩu */
export type ChangePasswordPayload = { currentPassword?: string; newPassword: string };

/** Một địa chỉ trong sổ địa chỉ giao hàng */
/** Miền của tỉnh/thành — dùng tính phí vận chuyển */
export type Region = 'NORTH' | 'CENTRAL' | 'SOUTH';

/** Tỉnh/thành theo danh mục hành chính từ 01/07/2025 (34 đơn vị) */
export type Province = { code: number; name: string; region: Region };

/** Xã/phường/đặc khu */
export type Ward = { code: number; name: string };

/** Vùng giao hàng so với kho: nội tỉnh / nội miền / liên miền */
export type ShippingZone = 'SAME_PROVINCE' | 'SAME_REGION' | 'OTHER_REGION';

/** Tỉnh/thành + xã/phường + số nhà, tên đường */
export type AddressLocation = { provinceCode: number; wardCode: number; street: string };

export type Address = {
  id: string;
  recipientName: string;
  phone: string;
  /** Địa chỉ đầy đủ để hiển thị: "số nhà/đường, xã/phường, tỉnh/thành" */
  address: string;
  /** null (cùng provinceCode, wardCode) => địa chỉ cũ chưa chọn tỉnh/thành, xã/phường — cần sửa lại */
  street: string | null;
  provinceCode: number | null;
  wardCode: number | null;
  isDefault: boolean;
};

export type AddressPayload = AddressLocation & { recipientName: string; phone: string; isDefault?: boolean };

// ------------------------------------------------------------------ Giỏ hàng

/** Biến thể đã chọn của 1 dòng giỏ hàng */
export type CartVariant = { id: string; name: string; options: string[]; imageUrl?: string | null };

export type CartLine = {
  product: Product;
  /** Biến thể đã chọn (null nếu sản phẩm không có biến thể) */
  variant?: CartVariant | null;
  quantity: number;
  /** Đơn giá sẽ trả (giá biến thể nếu có; giá flash sale nếu `flashSale`) */
  unitPrice: number;
  /** Đơn giá thường — để gạch ngang khi được giá flash sale (chỉ có khi giỏ hàng lưu trên server) */
  regularPrice?: number;
  /** Dòng được tính giá flash sale (còn đủ suất cho cả dòng) */
  flashSale?: boolean;
  /** Tồn kho hiện tại (chỉ có khi giỏ hàng lưu trên server) */
  stock?: number;
  /** false: sản phẩm ngừng bán / không đủ hàng => không thanh toán được */
  available: boolean;
  lineTotal: number;
  /** Tiền giảm mua kèm của dòng (đã gồm trong Cart.bundleDiscount) */
  bundleDiscount?: number;
};

export type ReorderIssueReason = 'UNAVAILABLE' | 'VARIANT_UNAVAILABLE' | 'OUT_OF_STOCK' | 'PARTIAL';

/** Kết quả "Mua lại" 1 đơn cũ */
export type ReorderResult = {
  cart: Cart;
  /** Số dòng của đơn cũ đã thêm (đủ hoặc 1 phần) vào giỏ */
  addedLines: number;
  /** slug = null: sản phẩm đã bị xoá */
  issues: { name: string; slug: string | null; reason: ReorderIssueReason; requested: number; added: number }[];
  /** Giá trong giỏ (đã tính flash sale) khác giá lúc mua */
  priceChanges: { name: string; oldPrice: number; newPrice: number }[];
};

export type Cart = {
  items: CartLine[];
  totalQuantity: number;
  /** Chỉ tính các dòng còn mua được (chưa trừ giảm mua kèm) */
  subtotal: number;
  /** Tổng giảm mua kèm; tiền hàng phải trả = subtotal − bundleDiscount */
  bundleDiscount?: number;
  bundles?: AppliedBundle[];
};

// ------------------------------------------------------------------ Mua kèm giảm giá

export type BundleDiscountType = 'PERCENT' | 'AMOUNT';
export type BundleStatus = 'HIDDEN' | 'SCHEDULED' | 'LIVE' | 'EXPIRED';

/** Ưu đãi mua kèm đã áp dụng trong giỏ / đơn */
export type AppliedBundle = { id: string; name: string; sets: number; discount: number };

/** Một sản phẩm trong bộ (trang chi tiết): kèm phân loại để chọn ngay trong khối mua kèm */
export type BundleItem = {
  product: Product;
  stock: number;
  /** Tên thuộc tính phân loại; rỗng = không có phân loại */
  options: string[];
  variants: ProductVariant[];
};

export type Bundle = {
  id: string;
  name: string;
  discountType: BundleDiscountType;
  discountValue: number;
  endsAt?: string | null;
  items: BundleItem[];
  /** Tổng giá 1 bộ theo giá đang bán (phân loại rẻ nhất) */
  price: number;
  /** Giá 1 bộ khi mua kèm */
  bundlePrice: number;
};

export type AdminBundle = {
  id: string;
  name: string;
  discountType: BundleDiscountType;
  discountValue: number;
  active: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  status: BundleStatus;
  products: Product[];
  /** Tổng giá hiện tại của 1 bộ (chưa flash sale) và giá sau giảm */
  regularPrice: number;
  bundlePrice: number;
  createdAt: string;
  updatedAt: string;
};

export type BundlePayload = {
  name: string;
  discountType: BundleDiscountType;
  discountValue: number;
  productIds: string[];
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

// ------------------------------------------------------------------ Đơn hàng

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'COD' | 'BANK_TRANSFER';

export type OrderItem = {
  id?: string;
  productId: string | null;
  productSlug: string;
  productName: string;
  variantId?: string | null;
  /** Tên biến thể lúc đặt, vd: "Đỏ / M" */
  variantName?: string | null;
  imageUrl?: string | null;
  placeholder?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  /** Mua với giá flash sale */
  flashSale?: boolean;
  /** Phần giảm mua kèm của dòng */
  bundleDiscount?: number;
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
  /** Giảm giá mua kèm */
  bundleDiscount?: number;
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
  /** Giảm giá mua kèm và các ưu đãi đã áp dụng */
  bundleDiscount: number;
  bundles: AppliedBundle[];
  /** Đang là 0 khi shippingPending */
  shippingFee: number;
  shippingZone?: ShippingZone | null;
  /** Chưa chọn tỉnh/thành nên chưa tính phí ship */
  shippingPending: boolean;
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

export type PlaceOrderPayload = AddressLocation & {
  recipientName: string;
  phone: string;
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
  /** CLAWBACK: thu hồi điểm đã tích khi hàng được trả lại hoàn tiền */
  type: 'EARN' | 'REDEEM' | 'REFUND' | 'CLAWBACK' | 'REFERRAL';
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

// ------------------------------------------------------------------ Đổi trả / hoàn tiền

export type ReturnType = 'REFUND' | 'EXCHANGE';
export type ReturnReason = 'DEFECTIVE' | 'WRONG_ITEM' | 'NOT_AS_DESCRIBED' | 'CHANGED_MIND' | 'OTHER';
export type ReturnStatus = 'REQUESTED' | 'APPROVED' | 'RECEIVED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

export type ReturnItem = {
  orderItemId: string;
  productId?: string | null;
  productSlug: string;
  productName: string;
  variantName?: string | null;
  imageUrl?: string | null;
  placeholder?: string | null;
  unitPrice: number;
  quantity: number;
  /** Đổi hàng: phân loại muốn nhận */
  exchangeVariantName?: string | null;
};

export type ReturnStatusEvent = {
  status: ReturnStatus;
  note?: string | null;
  actorType: OrderActorType;
  /** Chỉ có ở trang quản trị */
  actorName?: string | null;
  at: string;
};

export type ReturnRequest = {
  code: string;
  orderCode: string;
  type: ReturnType;
  reason: ReturnReason;
  description?: string | null;
  status: ReturnStatus;
  items: ReturnItem[];
  images: string[];
  bankAccount?: { bankName: string; accountNumber: string; accountHolder: string } | null;
  /** Tiền hàng tối đa được hoàn (không gồm phí ship) */
  maxRefund: number;
  /** Số tiền đã hoàn (khi hoàn tất) */
  refundAmount?: number | null;
  pointsReturned: number;
  pointsClawed: number;
  restocked: boolean;
  customer: CustomerRef;
  history: ReturnStatusEvent[];
  /** Khách tự huỷ được (chỉ khi đang chờ duyệt) */
  cancellable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ReturnableItem = {
  orderItemId: string;
  productId?: string | null;
  productSlug: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  imageUrl?: string | null;
  placeholder?: string | null;
  unitPrice: number;
  quantity: number;
  returnableQuantity: number;
  /** Các phân loại của sản phẩm để đổi (rỗng nếu không có biến thể) */
  exchangeOptions: { id: string; name: string; stock: number }[];
};

export type ReturnEligibility = {
  enabled: boolean;
  windowDays: number;
  deadline?: string | null;
  canRequest: boolean;
  blockedReason?: string | null;
  items: ReturnableItem[];
  requests: ReturnRequest[];
};

export type CreateReturnPayload = {
  type: ReturnType;
  reason: ReturnReason;
  description?: string;
  items: { orderItemId: string; quantity: number; exchangeVariantId?: string | null }[];
  images: string[];
  bankName?: string;
  bankAccount?: string;
  accountHolder?: string;
};

export type UpdateReturnStatusPayload = {
  status: ReturnStatus;
  note?: string;
  refundAmount?: number | null;
  restock?: boolean;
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
  optionNames: string[];
  variants: ProductVariant[];
  /** Ngưỡng sắp hết hàng riêng; null = mặc định của hệ thống */
  lowStockThreshold?: number | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminVariantPayload = {
  /** Biến thể có sẵn (sửa); bỏ trống => thêm mới */
  id?: string;
  options: string[];
  price: number;
  originalPrice?: number | null;
  stock: number;
  imageUrl?: string | null;
};

export type AdminProductPayload = {
  name: string;
  slug?: string;
  description?: string;
  categoryId: string;
  /** Bắt buộc khi không có biến thể (có biến thể => lấy giá thấp nhất / tổng tồn kho) */
  price?: number | null;
  originalPrice?: number | null;
  stock?: number | null;
  /** Tên thuộc tính biến thể (tối đa 2) */
  optionNames?: string[];
  variants?: AdminVariantPayload[];
  /** Ảnh theo thứ tự hiển thị (tối đa 8), ảnh đầu tiên là ảnh chính */
  images: string[];
  placeholder?: string;
  isNew: boolean;
  featured: boolean;
  active: boolean;
  lowStockThreshold?: number | null;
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

export type ProductImportAction = 'CREATE' | 'UPDATE' | 'UNCHANGED' | 'ERROR';

/** 1 dòng khi nhập sản phẩm từ Excel (câu chữ changes / warnings / errors do backend viết sẵn) */
export type ProductImportRow = {
  /** Số dòng trong Excel */
  row: number;
  action: ProductImportAction;
  slug?: string | null;
  name?: string | null;
  changes: string[];
  warnings: string[];
  errors: string[];
};

export type ProductImportResult = {
  /** true = đã ghi vào database */
  applied: boolean;
  total: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: number;
  rows: ProductImportRow[];
};

export type AdminCategoryPayload = { name: string; slug?: string; icon?: string; sortOrder?: number };

export type AdminUser = {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: Role;
  staffRoleId?: string | null;
  staffRoleName?: string | null;
  createdAt: string;
  /** Đã bật xác thực 2 lớp */
  twoFactorEnabled?: boolean;
};

export type StaffRole = {
  id: string;
  name: string;
  description?: string | null;
  permissions: Permission[];
  /** Số tài khoản đang dùng vai trò này */
  members: number;
  createdAt: string;
  updatedAt: string;
};

export type StaffRolePayload = { name: string; description?: string; permissions: Permission[] };

export type AuditLog = {
  id: string;
  createdAt: string;
  /** null nếu tài khoản đã bị xoá */
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  actorRole: Role;
  actorStaffRole?: string | null;
  /** "nhóm.hành-động", vd order.status */
  action: string;
  targetId?: string | null;
  targetLabel?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
};

export type AuditActor = { id: string; name: string; email: string };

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

// ------------------------------------------------------------------ Hạng thành viên & ví voucher

/** Hạng theo chi tiêu (đơn đã giao) trong 12 tháng gần nhất */
export type MemberTier = 'BRONZE' | 'SILVER' | 'GOLD';

export type TierInfo = { tier: MemberTier; minSpend: number; bonusPercent: number };

export type TierStatus = {
  tier: MemberTier;
  /** Tiền hàng đã trả của đơn giao thành công trong windowDays ngày gần nhất */
  spent: number;
  windowDays: number;
  /** Điểm thưởng cộng thêm (%) của hạng hiện tại */
  bonusPercent: number;
  nextTier?: MemberTier | null;
  nextSpend?: number | null;
  /** Còn thiếu bao nhiêu để lên hạng kế tiếp */
  remaining: number;
  tiers: TierInfo[];
};

/** Khách có dùng được voucher trong ví không (chưa xét đơn tối thiểu) */
export type VoucherState =
  'USABLE' | 'SCHEDULED' | 'EXPIRED' | 'EXHAUSTED' | 'DISABLED' | 'USED' | 'FIRST_ORDER_ONLY' | 'TIER_LOCKED';

export type Voucher = {
  id: string;
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  firstOrderOnly: boolean;
  oncePerUser: boolean;
  minTier?: MemberTier | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  /** Số lượt còn lại; null = không giới hạn */
  remaining?: number | null;
  /** Chỉ có trong ví của khách */
  state?: VoucherState | null;
};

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
  /** Hiện ở trang Mã giảm giá để khách lưu vào ví */
  collectible: boolean;
  /** Chỉ hạng này trở lên dùng được; null = mọi khách */
  minTier?: MemberTier | null;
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
  collectible: boolean;
  minTier?: MemberTier | null;
};

export type AdminFlashSaleSummary = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: FlashSaleStatus;
  itemCount: number;
  sold: number;
};

export type AdminFlashSaleItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl?: string | null;
  placeholder: string;
  /** Giá thường (sản phẩm có phân loại: phân loại rẻ nhất) */
  price: number;
  salePrice: number;
  stock: number;
  hasVariants: boolean;
  active: boolean;
  discountPercent: number;
  quantityLimit?: number | null;
  sold: number;
};

export type AdminFlashSale = Omit<AdminFlashSaleSummary, 'itemCount' | 'sold'> & { items: AdminFlashSaleItem[] };

export type FlashSalePayload = {
  name: string;
  startsAt: string;
  endsAt: string;
  items: { productId: string; discountPercent: number; quantityLimit?: number | null }[];
};

// ------------------------------------------------------------------ Thông báo

export type NotificationType = 'ORDER' | 'RETURN' | 'STOCK' | 'QUESTION' | 'CART' | 'REFERRAL';

export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  /** Đường dẫn trong ứng dụng, vd: /orders/DAT261215ABCDEF */
  link?: string | null;
  read: boolean;
  createdAt: string;
};

/** Đăng ký "Báo khi có hàng" của tôi cho 1 sản phẩm */
export type StockAlertStatus = {
  /** Đã đăng ký cho cả sản phẩm (sản phẩm không có phân loại) */
  product: boolean;
  variantIds: string[];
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

// ------------------------------------------------------------------ Hỏi đáp sản phẩm

/** answer = null: đang chờ cửa hàng trả lời (chỉ người hỏi thấy) */
export type ProductQuestion = {
  id: string;
  question: string;
  askerName: string;
  /** Người hỏi đã nhận hàng sản phẩm này */
  verifiedBuyer: boolean;
  createdAt: string;
  answer?: string | null;
  answeredAt?: string | null;
};

export type QuestionStatus = 'PENDING' | 'ANSWERED';

export type AdminQuestion = ProductQuestion & {
  askerEmail: string;
  answeredByName?: string | null;
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string | null;
  productPlaceholder?: string | null;
};

// ------------------------------------------------------------------ Kho hàng

/** Đơn vị tồn kho: sản phẩm không phân loại (variantId = null) hoặc 1 phân loại */
export type StockUnit = {
  productId: string;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
  slug: string;
  imageUrl?: string | null;
  placeholder?: string | null;
  active: boolean;
  stock: number;
  /** Giá vốn bình quân; null = chưa rõ */
  costPrice?: number | null;
  /** Ngưỡng sắp hết hàng đang áp dụng */
  threshold: number;
  /** Đang bán và tồn kho <= ngưỡng */
  low: boolean;
};

export type StockMovementType = 'INITIAL' | 'RECEIPT' | 'SALE' | 'CANCEL' | 'RETURN' | 'EXCHANGE' | 'ADJUSTMENT';

export type StockMovement = {
  id: string;
  productId: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  type: StockMovementType;
  /** Dương = tăng, âm = giảm */
  quantity: number;
  stockAfter: number;
  /** Mã đơn hàng / phiếu nhập / yêu cầu đổi trả */
  reference?: string | null;
  note?: string | null;
  actorName?: string | null;
  createdAt: string;
};

export type StockReceiptItem = {
  productId?: string | null;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
  quantity: number;
  unitCost: number;
  lineTotal: number;
};

export type StockReceipt = {
  code: string;
  supplier?: string | null;
  note?: string | null;
  totalCost: number;
  totalQuantity: number;
  createdByName?: string | null;
  createdAt: string;
  items: StockReceiptItem[];
};

export type StockReceiptPayload = {
  supplier?: string;
  note?: string;
  items: { productId: string; variantId?: string | null; quantity: number; unitCost: number }[];
};

export type StockAdjustmentPayload = {
  productId: string;
  variantId?: string | null;
  newStock: number;
  /** Đặt lại giá vốn; bỏ trống = giữ nguyên */
  costPrice?: number | null;
  note: string;
};

// ------------------------------------------------------------------ Báo cáo

/** Chỉ số 1 kỳ — tiền VND; tỉ lệ 0..1 (null = chưa đủ dữ liệu) */
export type ReportSummary = {
  placedOrders: number;
  cancelledOrders: number;
  cancelRate: number;
  deliveredOrders: number;
  customers: number;
  newCustomers: number;
  units: number;
  grossSales: number;
  discounts: number;
  refunds: number;
  shippingFees: number;
  /** Doanh thu thuần = tiền hàng − giảm giá − tiền hoàn (không gồm phí ship) */
  netSales: number;
  /** Doanh thu gồm phí ship (giống trang tổng quan) */
  revenue: number;
  cogs: number;
  /** Doanh thu thuần của các dòng có giá vốn */
  costedSales: number;
  grossProfit: number;
  grossMargin: number | null;
  /** costedSales / netSales */
  costCoverage: number | null;
  averageOrderValue: number;
  returnOrders: number;
  returnRate: number;
};

export type ReportGroupBy = 'DAY' | 'MONTH';

export type ReportSeriesPoint = { period: string; netSales: number; grossProfit: number; cogs: number; orders: number };

export type ReportOverview = {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  groupBy: ReportGroupBy;
  current: ReportSummary;
  previous: ReportSummary;
  series: ReportSeriesPoint[];
};

export type ReportProductSort = 'NET_SALES' | 'GROSS_PROFIT' | 'QUANTITY';

export type ReportProductRow = {
  productId: string | null;
  name: string;
  slug: string;
  orders: number;
  quantity: number;
  netSales: number;
  cogs: number;
  /** null khi sản phẩm chưa có giá vốn */
  grossProfit: number | null;
  grossMargin: number | null;
  fullyCosted: boolean;
  share: number;
};

export type ReportCategoryRow = {
  categoryId: string | null;
  name: string;
  quantity: number;
  netSales: number;
  grossProfit: number | null;
  grossMargin: number | null;
  share: number;
};

export type ReportProducts = {
  from: string;
  to: string;
  totalNetSales: number;
  products: ReportProductRow[];
  categories: ReportCategoryRow[];
};

export type ReportChannelRow = { key: string; label: string; orders: number; netSales: number; share: number };

export type ReportCustomers = {
  from: string;
  to: string;
  totalNetSales: number;
  newCustomers: number;
  newSales: number;
  returningCustomers: number;
  returningSales: number;
  topCustomers: { userId: string; fullName: string; email: string; orders: number; netSales: number }[];
  payments: ReportChannelRow[];
  provinces: ReportChannelRow[];
  coupons: { code: string; orders: number; discount: number; netSales: number }[];
};

export type ReportInventoryRow = {
  productId: string;
  variantId?: string | null;
  productName: string;
  variantName?: string | null;
  slug: string;
  stock: number;
  costPrice: number | null;
  stockValue: number | null;
  soldQuantity: number;
  lastSoldAt: string | null;
  /** Số ngày còn đủ hàng theo tốc độ bán; null khi không bán được */
  daysOfCover: number | null;
};

export type ReportInventory = {
  days: number;
  stockQuantity: number;
  stockValue: number;
  uncostedUnits: number;
  runningOut: ReportInventoryRow[];
  slowMovers: ReportInventoryRow[];
};

// ------------------------------------------------------------------ Banner trang chủ

/** HERO = carousel đầu trang chủ; HOME_MIDDLE = dải banner giữa trang */
export type BannerPlacement = 'HERO' | 'HOME_MIDDLE';
/** Màu chữ đè lên ảnh; NONE = ảnh đã có sẵn chữ */
export type BannerTextStyle = 'LIGHT' | 'DARK' | 'NONE';
export type BannerStatus = 'LIVE' | 'SCHEDULED' | 'HIDDEN' | 'EXPIRED';

/** Nội dung hiển thị của 1 banner (dùng chung cho trang chủ và xem trước khi soạn) */
export type BannerContent = {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  /** "/products?..." (trong cửa hàng) hoặc https://... */
  linkUrl?: string | null;
  buttonText?: string | null;
  textStyle: BannerTextStyle;
};

export type Banner = BannerContent & { id: string; placement: BannerPlacement };

export type AdminBanner = Banner & {
  position: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  status: BannerStatus;
  clicks: number;
  createdAt: string;
  updatedAt: string;
};

export type BannerPayload = BannerContent & {
  placement: BannerPlacement;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

// ---------------------------------------------------------------- Nhắc giỏ hàng bỏ quên (quản trị)

export type CartReminderSettings = {
  enabled: boolean;
  /** Giỏ không đổi bao nhiêu giờ thì nhắc (1–72) */
  delayHours: number;
  /** Voucher gửi kèm (tự lưu vào ví của khách); null = không kèm */
  coupon: { id: string; code: string; description?: string | null; status: CouponStatus } | null;
  updatedAt: string;
};

export type CartReminderSettingsPayload = { enabled: boolean; delayHours: number; couponId: string | null };

export type CartReminderStats = {
  days: number;
  sent: number;
  /** Lời nhắc mà khách đặt hàng trong 7 ngày sau đó */
  recovered: number;
  recoveredRevenue: number;
  recoveryRate: number;
};

export type CartReminderRow = {
  id: number;
  customerName: string;
  email: string;
  itemCount: number;
  cartValue: number;
  couponCode: string | null;
  sentAt: string;
  /** null: khách chưa đặt hàng */
  orderCode: string | null;
  orderTotal: number | null;
  recoveredAt: string | null;
};

// ---------------------------------------------------------------- Giới thiệu bạn bè

export type ReferralStatus = 'PENDING' | 'REWARDED' | 'LIMITED';

export type ReferralSummary = {
  /** false: chương trình (hoặc điểm thưởng) đang tắt */
  enabled: boolean;
  code: string | null;
  referrerPoints: number;
  refereePoints: number;
  monthlyCap: number;
  invited: number;
  completed: number;
  pointsEarned: number;
  friends: {
    name: string;
    joinedAt: string;
    status: ReferralStatus;
    pointsEarned: number;
    rewardedAt: string | null;
  }[];
};

export type ReferralInvite = { referrerName: string; refereePoints: number };
