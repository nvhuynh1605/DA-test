import { FireFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

/** Thanh "đã bán" của sản phẩm flash sale; không giới hạn suất thì chỉ hiện số đã bán */
export function FlashSaleProgress({ sold, quantityLimit }: { sold: number; quantityLimit?: number | null }) {
  const { t } = useTranslation();
  const soldOut = quantityLimit != null && sold >= quantityLimit;
  const left = quantityLimit == null ? null : Math.max(quantityLimit - sold, 0);
  const percent = quantityLimit ? Math.min(100, Math.round((sold / quantityLimit) * 100)) : 100;
  const label = soldOut
    ? t('flashSale.soldOut')
    : left != null && left <= Math.max(3, Math.ceil((quantityLimit ?? 0) * 0.2))
      ? t('flashSale.left', { count: left })
      : t('flashSale.sold', { count: sold });

  // Nhãn nằm giữa thanh: phần tô chưa qua giữa thì nền là màu nhạt → dùng chữ tối cho đủ tương phản
  const filledPastCenter = quantityLimit == null || percent >= 55;

  return (
    <div
      className="relative h-5 overflow-hidden rounded-full bg-orange-100"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={quantityLimit ?? undefined}
      aria-valuenow={quantityLimit == null ? undefined : sold}
    >
      <div
        className={soldOut ? 'h-full bg-slate-300' : 'h-full bg-gradient-to-r from-orange-400 to-red-500'}
        style={{ width: `${quantityLimit == null ? 100 : Math.max(percent, 8)}%` }}
      />
      <span
        className={
          soldOut
            ? 'absolute inset-0 flex items-center justify-center gap-1 text-xs font-semibold text-slate-600'
            : filledPastCenter
              ? 'absolute inset-0 flex items-center justify-center gap-1 text-xs font-semibold text-white [text-shadow:0_1px_1px_rgb(0_0_0/0.45)]'
              : 'absolute inset-0 flex items-center justify-center gap-1 text-xs font-semibold text-red-700'
        }
      >
        {!soldOut && <FireFilled aria-hidden />}
        {label}
      </span>
    </div>
  );
}
