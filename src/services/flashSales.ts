/** Flash sale (API công khai). Chưa có VITE_API_URL => không có flash sale. */
import { API_URL, apiRequest } from '../lib/api';
import type { CurrentFlashSales } from '../types';

export const flashSaleService = {
  /** Flash sale đang diễn ra (sắp kết thúc trước) + flash sale sắp diễn ra gần nhất */
  async current(): Promise<CurrentFlashSales> {
    if (API_URL) return apiRequest<CurrentFlashSales>('/flash-sales/current');
    return { active: [], upcoming: null };
  },
};
