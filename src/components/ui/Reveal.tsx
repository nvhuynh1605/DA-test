import type { ReactNode } from 'react';
import * as m from 'motion/react-m';

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Độ trễ (giây) — dùng để tạo hiệu ứng lần lượt cho danh sách */
  delay?: number;
  /** Hướng trượt vào */
  from?: 'bottom' | 'left' | 'right';
  /** Thẻ HTML render ra — dùng "li" khi nằm trong <ul> */
  as?: 'div' | 'li';
};

const offsets = {
  bottom: { x: 0, y: 24 },
  left: { x: -32, y: 0 },
  right: { x: 32, y: 0 },
};

/**
 * Hiện dần nội dung khi cuộn tới (chỉ chạy 1 lần).
 * Tự tắt chuyển động nếu người dùng bật "giảm chuyển động" (MotionConfig reducedMotion="user").
 */
export function Reveal({ children, className, delay = 0, from = 'bottom', as = 'div' }: RevealProps) {
  const Component = as === 'li' ? m.li : m.div;

  return (
    <Component
      className={className}
      initial={{ opacity: 0, ...offsets[from] }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      {children}
    </Component>
  );
}
