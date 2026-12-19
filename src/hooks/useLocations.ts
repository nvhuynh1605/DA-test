import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../lib/query';
import { locationService } from '../services/locations';
import type { Province, Ward } from '../types';

const DAY = 24 * 60 * 60 * 1000;

/** "Thành phố Hồ Chí Minh" => "Hồ Chí Minh", "Phường Bến Thành" => "Bến Thành" — để sắp xếp theo tên riêng */
const PREFIX = /^(thành phố|tỉnh|phường|xã|đặc khu)\s+/i;
const collator = new Intl.Collator('vi');
const byName = <T extends { name: string }>(a: T, b: T) =>
  collator.compare(a.name.replace(PREFIX, ''), b.name.replace(PREFIX, ''));

/** 34 tỉnh/thành, xếp theo tên (bỏ "Thành phố"/"Tỉnh"). Dữ liệu hầu như không đổi => giữ cả ngày. */
export function useProvinces() {
  return useQuery({
    queryKey: queryKeys.provinces,
    queryFn: locationService.provinces,
    select: (provinces: Province[]) => [...provinces].sort(byName),
    staleTime: DAY,
    gcTime: DAY,
  });
}

/** Xã/phường của tỉnh đang chọn; chưa chọn tỉnh => không gọi API */
export function useWards(provinceCode?: number | null) {
  return useQuery({
    queryKey: queryKeys.wards(provinceCode ?? 0),
    queryFn: () => locationService.wards(provinceCode!),
    select: (wards: Ward[]) => [...wards].sort(byName),
    enabled: provinceCode != null,
    staleTime: DAY,
    gcTime: DAY,
  });
}
