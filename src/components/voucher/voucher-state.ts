import type { TFunction } from 'i18next';
import { formatPrice } from '../../lib/format';
import type { Voucher } from '../../types';

/**
 * Lý do voucher trong ví chưa dùng được (null = dùng được).
 * @param subtotal tạm tính của giỏ hàng — có thì xét thêm đơn tối thiểu
 */
export function voucherBlockedReason(t: TFunction, v: Voucher, subtotal?: number): string | null {
  if (v.state && v.state !== 'USABLE') {
    return v.state === 'TIER_LOCKED' && v.minTier
      ? t('vouchers.state.TIER_LOCKED', { tier: t(`tier.name.${v.minTier}`) })
      : t(`vouchers.state.${v.state}`);
  }
  if (subtotal != null && subtotal < v.minOrderAmount) {
    return t('vouchers.needMore', { amount: formatPrice(v.minOrderAmount - subtotal) });
  }
  return null;
}
