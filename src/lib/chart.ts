import { useEffect, useRef, useState } from 'react';

/** Màu chuỗi dữ liệu theo thứ tự cố định (palette đã kiểm tra mù màu): 1 = xanh dương, 2 = cam */
export const SERIES_COLORS = ['#257de0', '#f47230'] as const;

/**
 * Thang chia trục y "đẹp" (bước 1, 2, 2.5, 5 × 10^n) phủ [min, max]; luôn gồm 0.
 * @returns các mốc tăng dần, mốc đầu ≤ min, mốc cuối ≥ max
 */
export function niceScale(min: number, max: number, count = 4) {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  if (hi - lo <= 0) return [0, 1];
  const raw = (hi - lo) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * power).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.floor(lo / step) * step; v < hi + step; v += step) ticks.push(v);
  return ticks;
}

/** Thang chia từ 0 tới max */
export function niceTicks(max: number, count = 4) {
  return niceScale(0, max, count);
}

/** Cột bo tròn ở đầu (4px), đáy vuông nằm trên trục */
export function barPath(x: number, y: number, width: number, height: number, radius = 4) {
  const r = Math.min(radius, width / 2, height);
  const bottom = y + height;
  return [
    `M${x},${bottom}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + width - r}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `V${bottom}`,
    'Z',
  ].join(' ');
}

/** Độ rộng hiện tại của phần tử (theo dõi khi đổi kích thước) */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** "2026-12-01" => Date (giờ địa phương, tránh lệch múi giờ khi parse ISO) */
export function parsePeriod(period: string) {
  const [y, m, d] = period.split('-').map(Number);
  return new Date(y, m - 1, d);
}
