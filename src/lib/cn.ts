import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Gộp className có điều kiện + tự xử lý xung đột class Tailwind.
 * vd: cn('px-4 py-2', isActive && 'bg-brand-500', className)
 *     cn('px-4', 'px-8') => 'px-8'
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
