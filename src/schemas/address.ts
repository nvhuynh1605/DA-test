/**
 * Người nhận + địa chỉ giao hàng: dùng chung cho trang thanh toán và sổ địa chỉ.
 * Quy tắc khớp backend (OrderDtos.PlaceOrderRequest, AddressDtos.AddressRequest).
 */
import type { TFunction } from 'i18next';
import { z } from 'zod';
import { VN_PHONE_REGEX } from './auth';

/** Số địa chỉ tối đa trong sổ địa chỉ (backend: AddressService.MAX_ADDRESSES) */
export const MAX_ADDRESSES = 10;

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
  address: z.string().trim().min(1, t('checkout.validation.address')).min(10, t('checkout.validation.addressMin')),
});

export const createAddressSchema = (t: TFunction) => z.object({ ...createAddressFields(t), isDefault: z.boolean() });

export type AddressFormInput = z.input<ReturnType<typeof createAddressSchema>>;
export type AddressFormValues = z.output<ReturnType<typeof createAddressSchema>>;

/** Cùng người nhận, số điện thoại, địa chỉ (không phân biệt hoa thường, khoảng trắng thừa) — như backend */
export function sameAddress(
  a: { recipientName: string; phone: string; address: string },
  b: { recipientName: string; phone: string; address: string },
) {
  const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase();
  const phone = (v: string) => v.replace(/[\s.-]/g, '');
  return (
    norm(a.recipientName) === norm(b.recipientName) &&
    phone(a.phone) === phone(b.phone) &&
    norm(a.address) === norm(b.address)
  );
}
