/**
 * Kiểu dữ liệu dùng chung. Đây cũng là "hợp đồng" (contract) để backend trả về đúng format.
 */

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
  originalPrice?: number;
  rating: number;
  soldCount: number;
  /** URL ảnh sản phẩm. Khi chưa có sẽ hiển thị `placeholder` */
  imageUrl?: string;
  placeholder: string;
  isNew?: boolean;
};

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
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
