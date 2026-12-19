/**
 * Người nhận + địa chỉ giao hàng: dùng chung cho trang thanh toán và sổ địa chỉ.
 * Quy tắc khớp backend (OrderDtos.PlaceOrderRequest, AddressDtos.AddressRequest).
 */
import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { Address } from '../types';
import { VN_PHONE_REGEX } from './auth';

/** Số địa chỉ tối đa trong sổ địa chỉ (backend: AddressService.MAX_ADDRESSES) */
export const MAX_ADDRESSES = 10;

/** Ô chọn bắt buộc: chưa chọn thì là undefined, validate xong chắc chắn là number */
const requiredCode = (message: string) =>
  z
    .number()
    .optional()
    .pipe(z.number({ error: message }));

export const createAddressFields = (t: TFunction) => ({
  recipientName: z
    .string()
    .trim()
    .min(1, t('checkout.validation.recipientName'))
    .min(2, t('checkout.validation.recipientNameMin')),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.-]/g, ''))
    .pipe(z.string().regex(VN_PHONE_REGEX, t('checkout.validation.phone'))),
  provinceCode: requiredCode(t('checkout.validation.province')),
  wardCode: requiredCode(t('checkout.validation.ward')),
  street: z
    .string()
    .trim()
    .min(1, t('checkout.validation.street'))
    .min(3, t('checkout.validation.streetMin'))
    .max(200, t('checkout.validation.streetMax')),
});

export const createAddressSchema = (t: TFunction) => z.object({ ...createAddressFields(t), isDefault: z.boolean() });

export type AddressFormInput = z.input<ReturnType<typeof createAddressSchema>>;
export type AddressFormValues = z.output<ReturnType<typeof createAddressSchema>>;

/** Địa chỉ lưu trước khi có danh mục tỉnh/thành mới: chỉ có chữ tự do, cần chọn lại tỉnh/thành, xã/phường */
export const isLegacyAddress = (address: Address) => address.provinceCode == null || address.wardCode == null;

type Comparable = {
  recipientName: string;
  phone: string;
  provinceCode?: number | null;
  wardCode?: number | null;
  street?: string | null;
};

/** Cùng người nhận, số điện thoại, tỉnh, xã, số nhà/đường (không phân biệt hoa thường, khoảng trắng thừa) */
export function sameAddress(a: Comparable, b: Comparable) {
  const norm = (v?: string | null) => (v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  const phone = (v: string) => v.replace(/[\s.-]/g, '');
  return (
    a.provinceCode != null &&
    a.provinceCode === b.provinceCode &&
    a.wardCode === b.wardCode &&
    norm(a.recipientName) === norm(b.recipientName) &&
    phone(a.phone) === phone(b.phone) &&
    norm(a.street) === norm(b.street)
  );
}
