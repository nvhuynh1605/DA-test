import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { Reveal } from './Reveal';

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
  /** Nút/link bên phải (chỉ hiển thị khi align="left") */
  action?: ReactNode;
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  action,
  className,
}: SectionHeadingProps) {
  const isCenter = align === 'center';

  return (
    <Reveal
      className={cn(
        'mb-10 sm:mb-12',
        isCenter ? 'mx-auto max-w-2xl text-center' : 'flex flex-wrap items-end justify-between gap-4',
        className,
      )}
    >
      <div>
        {eyebrow && <p className="mb-2 text-sm font-semibold tracking-wider text-brand-600 uppercase">{eyebrow}</p>}
        <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-lg text-slate-600">{description}</p>}
      </div>
      {!isCenter && action}
    </Reveal>
  );
}
