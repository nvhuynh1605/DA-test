import type { AdminVariantPayload, ProductVariant } from '../types';

/** Biến thể khớp đủ mọi thuộc tính đã chọn */
export function findVariant(variants: ProductVariant[], selection: (string | null)[]) {
  return variants.find((v) => v.options.every((value, i) => selection[i] === value)) ?? null;
}

/** Giá trị của ô biến thể trong form sản phẩm (trang quản trị) */
export type VariantConfig = {
  /** Tên thuộc tính, tối đa 2 (vd: ["Màu sắc", "Kích cỡ"]) */
  optionNames: string[];
  /** Giá trị của từng thuộc tính (vd: [["Đỏ", "Xanh"], ["S", "M"]]) — dùng để tạo tổ hợp */
  optionValues: string[][];
  variants: AdminVariantPayload[];
};

export const EMPTY_VARIANT_CONFIG: VariantConfig = { optionNames: [''], optionValues: [[]], variants: [] };

/** Dựng giá trị ban đầu của ô biến thể từ sản phẩm đang sửa */
export function variantConfigFrom(optionNames: string[], variants: AdminVariantPayload[]): VariantConfig {
  if (optionNames.length === 0) return EMPTY_VARIANT_CONFIG;
  return {
    optionNames,
    optionValues: optionNames.map((_, i) => [...new Set(variants.map((v) => v.options[i]).filter(Boolean))]),
    variants,
  };
}
