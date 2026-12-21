import {
  GiftOutlined,
  InboxOutlined,
  QuestionCircleOutlined,
  RollbackOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { formatRelativeTime } from '../../lib/format';
import type { AppNotification, NotificationType } from '../../types';

const TYPE_STYLE: Record<NotificationType, { icon: ReactNode; className: string }> = {
  ORDER: { icon: <ShoppingOutlined />, className: 'bg-brand-50 text-brand-600' },
  RETURN: { icon: <RollbackOutlined />, className: 'bg-amber-50 text-amber-600' },
  STOCK: { icon: <InboxOutlined />, className: 'bg-emerald-50 text-emerald-600' },
  QUESTION: { icon: <QuestionCircleOutlined />, className: 'bg-violet-50 text-violet-600' },
  CART: { icon: <ShoppingCartOutlined />, className: 'bg-orange-50 text-orange-500' },
  REFERRAL: { icon: <GiftOutlined />, className: 'bg-pink-50 text-pink-600' },
};

/** Danh sách thông báo — dùng ở chuông trên header và trang Thông báo */
export function NotificationList({
  items,
  onOpen,
  compact,
}: {
  items: AppNotification[];
  onOpen: (notification: AppNotification) => void;
  /** Bản thu gọn trong chuông: nội dung 2 dòng */
  compact?: boolean;
}) {
  const { t, i18n } = useTranslation();

  return (
    <ul className="m-0 list-none divide-y divide-slate-100 p-0">
      {items.map((n) => {
        const style = TYPE_STYLE[n.type];
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onOpen(n)}
              className={cn(
                'flex w-full cursor-pointer gap-3 border-0 px-3 py-3 text-left transition hover:bg-slate-50',
                n.read ? 'bg-white' : 'bg-brand-50/40',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base',
                  style.className,
                )}
              >
                {style.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className={cn('text-sm text-slate-900', !n.read && 'font-semibold')}>{n.title}</span>
                  {!n.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500">
                      <span className="sr-only">{t('notifications.unread')}</span>
                    </span>
                  )}
                </span>
                {n.body && (
                  <span className={cn('mt-0.5 block text-sm text-slate-600', compact && 'line-clamp-2')}>{n.body}</span>
                )}
                <time dateTime={n.createdAt} className="mt-1 block text-xs text-slate-400">
                  {formatRelativeTime(n.createdAt, i18n.language)}
                </time>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
