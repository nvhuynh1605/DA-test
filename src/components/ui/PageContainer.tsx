import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type PageContainerProps = {
  title?: ReactNode;
  /** Nút/link bên phải tiêu đề */
  extra?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Khung chung cho các trang bên trong cửa hàng (danh sách, giỏ hàng, đơn hàng...) */
export function PageContainer({ title, extra, className, children }: PageContainerProps) {
  return (
    <div className={cn('mx-auto min-h-[60vh] max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8', className)}>
      {(title || extra) && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          {title && <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>}
          {extra}
        </div>
      )}
      {children}
    </div>
  );
}
