import type { BannerPlacement } from '../types';

/** Khung ảnh banner theo vị trí (Tailwind) — ảnh được cắt (object-cover) cho vừa khung */
export const BANNER_ASPECT: Record<BannerPlacement, string> = {
  HERO: 'aspect-[4/3] sm:aspect-[8/3]',
  HOME_MIDDLE: 'aspect-[2/1]',
};
