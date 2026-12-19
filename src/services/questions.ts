/**
 * Hỏi đáp sản phẩm
 *   GET    /products/{slug}/questions          câu hỏi đã trả lời (công khai)
 *   GET    /account/questions/{slug}           câu hỏi của tôi (kể cả đang chờ)
 *   POST   /account/questions/{slug}           đặt câu hỏi
 *   DELETE /account/questions/{slug}/{id}      xoá câu hỏi chưa được trả lời
 *   GET    /admin/questions, /pending-count    quản trị: danh sách, số câu chờ trả lời
 *   PUT    /admin/questions/{id}/answer        trả lời / sửa câu trả lời
 *   DELETE /admin/questions/{id}
 */
import { apiRequest, apiSend, toQueryString } from '../lib/api';
import type { AdminQuestion, Page, ProductQuestion, QuestionStatus } from '../types';

const mine = (slug: string) => `/account/questions/${encodeURIComponent(slug)}`;

export const questionService = {
  list: (slug: string, page = 1, size = 5) =>
    apiRequest<Page<ProductQuestion>>(
      `/products/${encodeURIComponent(slug)}/questions${toQueryString({ page, size })}`,
    ),
  mine: (slug: string) => apiRequest<ProductQuestion[]>(mine(slug)),
  ask: (slug: string, question: string) => apiSend<ProductQuestion>('POST', mine(slug), { question }),
  remove: (slug: string, id: string) => apiSend<void>('DELETE', `${mine(slug)}/${id}`),

  adminList: (params: { status?: QuestionStatus; keyword?: string; page?: number; size?: number }) =>
    apiRequest<Page<AdminQuestion>>(`/admin/questions${toQueryString(params)}`),
  pendingCount: () => apiRequest<number>('/admin/questions/pending-count'),
  answer: (id: string, answer: string) => apiSend<AdminQuestion>('PUT', `/admin/questions/${id}/answer`, { answer }),
  adminRemove: (id: string) => apiSend<void>('DELETE', `/admin/questions/${id}`),
};
