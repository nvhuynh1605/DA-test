/**
 * Đánh giá sản phẩm.
 *   GET    /products/{slug}/reviews      (công khai)
 *   GET    /account/reviews/{slug}       đánh giá của tôi + có được đánh giá không
 *   PUT    /account/reviews/{slug}       viết / sửa (chỉ khi đã nhận hàng)
 *   DELETE /account/reviews/{slug}
 *   DELETE /admin/reviews/{id}           quản trị viên gỡ đánh giá
 */
import { apiRequest, apiSend, apiUpload, toQueryString } from '../lib/api';
import type { MyReview, ProductReviews, Review, ReviewPayload } from '../types';

const mine = (slug: string) => `/account/reviews/${encodeURIComponent(slug)}`;

export const reviewService = {
  list: (slug: string, page = 1, size = 5) =>
    apiRequest<ProductReviews>(`/products/${encodeURIComponent(slug)}/reviews${toQueryString({ page, size })}`),
  mine: (slug: string) => apiRequest<MyReview>(mine(slug)),
  save: (slug: string, payload: ReviewPayload) => apiSend<Review>('PUT', mine(slug), payload),
  remove: (slug: string) => apiSend<void>('DELETE', mine(slug)),
  removeByAdmin: (id: string) => apiSend<void>('DELETE', `/admin/reviews/${id}`),
  /** Tải 1 ảnh cho đánh giá => đường dẫn ảnh để gửi kèm trong images */
  uploadImage: (file: File) => apiUpload<{ url: string }>('/account/uploads/review-images', file),
};
