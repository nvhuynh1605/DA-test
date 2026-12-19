import { apiRequest } from '../lib/api';
import type { Province, Ward } from '../types';

/** Danh mục tỉnh/thành, xã/phường (công khai, backend cho trình duyệt cache 1 ngày) */
export const locationService = {
  provinces: () => apiRequest<Province[]>('/locations/provinces'),
  wards: (provinceCode: number) => apiRequest<Ward[]>(`/locations/provinces/${provinceCode}/wards`),
};
