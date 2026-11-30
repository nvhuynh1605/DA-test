import { ShoppingFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

type LogoProps = {
  /** Dùng trên nền màu đậm */
  inverted?: boolean;
  className?: string;
};

export function Logo({ inverted, className }: LogoProps) {
  const { t } = useTranslation();

  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span
        className={cn(
          'flex h-9 w-9 items-center justify-center rounded-xl text-lg',
          inverted ? 'bg-white text-brand-500' : 'bg-gradient-to-br from-brand-400 to-brand-600 text-white',
        )}
      >
        <ShoppingFilled />
      </span>
      <span className={cn('text-2xl font-extrabold tracking-tight', inverted ? 'text-white' : 'text-slate-900')}>
        {t('common.brand')}
      </span>
    </span>
  );
}
