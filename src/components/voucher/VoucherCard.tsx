import type { ReactNode } from 'react';
import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { formatDate, formatPrice } from '../../lib/format';
import type { Voucher } from '../../types';

/** 30.000 => "30K", 1.500.000 => "1,5tr" — vừa khung bên trái của thẻ */
function compactMoney(value: number, language: string) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString(language, { maximumFractionDigits: 1 })}${language === 'vi' ? 'tr' : 'M'}`;
  }
  if (value >= 1_000) return `${(value / 1_000).toLocaleString(language, { maximumFractionDigits: 1 })}K`;
  return formatPrice(value);
}

type Props = {
  voucher: Voucher;
  /** Nút bên phải (Lưu / Dùng / Xoá...) */
  action?: ReactNode;
  /** Lý do không dùng được (hiện thành nhãn, thẻ mờ đi) */
  blockedReason?: string | null;
  highlighted?: boolean;
};

/** Thẻ voucher kiểu "vé": mức giảm bên trái, mã + điều kiện + hạn dùng bên phải */
export function VoucherCard({ voucher: v, action, blockedReason, highlighted }: Props) {
  const { t, i18n } = useTranslation();
  const headline = v.discountType === 'PERCENT' ? `${v.discountValue}%` : compactMoney(v.discountValue, i18n.language);
  const conditions = [
    v.minOrderAmount > 0 ? t('vouchers.minOrder', { value: formatPrice(v.minOrderAmount) }) : t('vouchers.anyOrder'),
    v.maxDiscount ? t('vouchers.maxDiscount', { value: formatPrice(v.maxDiscount) }) : null,
    v.firstOrderOnly ? t('vouchers.firstOrderOnly') : null,
    v.oncePerUser ? t('vouchers.oncePerUser') : null,
  ].filter(Boolean);
  const scheduled = v.startsAt != null && new Date(v.startsAt).getTime() > Date.now();

  return (
    <article
      className={cn(
        'flex overflow-hidden rounded-xl border bg-white transition',
        highlighted ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200',
      )}
    >
      <div
        className={cn(
          'flex w-24 shrink-0 flex-col items-center justify-center gap-0.5 border-r-2 border-dashed border-white/70 p-2 text-center text-white sm:w-28',
          v.minTier
            ? 'bg-gradient-to-br from-amber-500 to-orange-600'
            : 'bg-gradient-to-br from-brand-500 to-brand-700',
          blockedReason && 'grayscale',
        )}
      >
        <span className="text-xs font-medium uppercase opacity-90">{t('vouchers.offShort')}</span>
        <span className="text-xl leading-tight font-extrabold sm:text-2xl">{headline}</span>
        {v.minTier && (
          <span className="mt-1 rounded bg-white/20 px-1.5 text-[11px] font-semibold">
            {t('vouchers.tierOnly', { tier: t(`tier.name.${v.minTier}`) })}
          </span>
        )}
      </div>
      <div className={cn('flex min-w-0 flex-1 flex-col gap-1 p-3', blockedReason && 'opacity-70')}>
        <div className="flex items-start justify-between gap-2">
          <p className="font-mono text-sm font-bold tracking-wide text-slate-900">{v.code}</p>
          {blockedReason && (
            <Tag color="default" className="m-0 shrink-0">
              {blockedReason}
            </Tag>
          )}
        </div>
        {v.description && <p className="line-clamp-2 text-sm text-slate-700">{v.description}</p>}
        <p className="text-xs text-slate-500">{conditions.join(' · ')}</p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
          <p className="text-xs text-slate-500">
            {scheduled
              ? t('vouchers.startsAt', { date: formatDate(v.startsAt!, i18n.language) })
              : v.expiresAt
                ? t('vouchers.expires', { date: formatDate(v.expiresAt, i18n.language) })
                : t('vouchers.noExpiry')}
            {v.remaining != null && v.remaining <= 50 && (
              <span className="ml-1 font-medium text-rose-600">
                · {t('vouchers.remaining', { count: v.remaining })}
              </span>
            )}
          </p>
          {action}
        </div>
      </div>
    </article>
  );
}
