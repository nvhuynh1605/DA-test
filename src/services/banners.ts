/** Banner trang chủ (API công khai). Chưa có VITE_API_URL => không có banner (hiện khối giới thiệu mặc định). */
import { API_URL, apiRequest } from '../lib/api';
import type { Banner } from '../types';

export const bannerService = {
  /** Banner đang hiện (theo vị trí rồi thứ tự) */
  async live(): Promise<Banner[]> {
    if (!API_URL) return [];
    return apiRequest<Banner[]>('/banners');
  },

  /** Ghi nhận lượt bấm — không chờ, không báo lỗi; keepalive => vẫn gửi xong khi trang chuyển đi */
  click(id: string) {
    if (!API_URL) return;
    void fetch(`${API_URL}/banners/${encodeURIComponent(id)}/click`, { method: 'POST', keepalive: true }).catch(
      () => undefined,
    );
  },
};
