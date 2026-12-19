import { useTranslation } from 'react-i18next';
import { countdownParts, useCountdown } from '../../hooks/useCountdown';
import { cn } from '../../lib/cn';

const pad = (value: number) => String(value).padStart(2, '0');

/** Đồng hồ đếm ngược dạng ô số: [1 ngày] 02 : 03 : 04 */
export function FlashCountdown({
  target,
  onEnd,
  className,
}: {
  target: string;
  onEnd?: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const { days, hours, minutes, seconds } = countdownParts(useCountdown(target, onEnd));
  const box = 'inline-flex min-w-8 justify-center rounded-md bg-slate-900 px-1.5 py-0.5 font-mono font-bold text-white';

  return (
    <span
      role="timer"
      aria-label={t('flashSale.timerLabel', { days, hours, minutes, seconds })}
      className={cn('inline-flex items-center gap-1 tabular-nums', className)}
    >
      {days > 0 && <span className={box}>{t('flashSale.days', { count: days })}</span>}
      <span className={box}>{pad(hours)}</span>
      <span aria-hidden>:</span>
      <span className={box}>{pad(minutes)}</span>
      <span aria-hidden>:</span>
      <span className={box}>{pad(seconds)}</span>
    </span>
  );
}
