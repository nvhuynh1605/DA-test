import { CrownFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import type { MemberTier } from '../../types';

const STYLE: Record<MemberTier, string> = {
  BRONZE: 'bg-orange-100 text-orange-800',
  SILVER: 'bg-slate-200 text-slate-700',
  GOLD: 'bg-amber-100 text-amber-800',
};

/** Nhãn hạng thành viên: Đồng / Bạc / Vàng */
export function TierBadge({ tier, className }: { tier: MemberTier; className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold',
        STYLE[tier],
        className,
      )}
    >
      <CrownFilled aria-hidden />
      {t(`tier.name.${tier}`)}
    </span>
  );
}
