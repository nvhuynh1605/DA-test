import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { mediaUrl } from '../../lib/api';
import { cn } from '../../lib/cn';
import { ProductImage } from '../ui/ProductImage';

type ProductGalleryProps = {
  name: string;
  images: string[];
  placeholder?: string | null;
  /** Nhãn đè lên ảnh lớn (giảm giá, NEW) */
  badges?: ReactNode;
  /** Chuyển ảnh lớn sang ảnh này mỗi khi giá trị thay đổi (vd: ảnh của biến thể vừa chọn) */
  highlight?: string | null;
};

/** Ảnh lớn + hàng ảnh nhỏ để chọn (chỉ hiện khi sản phẩm có từ 2 ảnh) */
export function ProductGallery({ name, images, placeholder, badges, highlight }: ProductGalleryProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(0);
  // Điều chỉnh state ngay khi render (không cần effect): chọn biến thể khác => hiện ảnh của biến thể đó
  const [shownHighlight, setShownHighlight] = useState(highlight);
  if (highlight !== shownHighlight) {
    setShownHighlight(highlight);
    const index = highlight ? images.indexOf(highlight) : -1;
    if (index >= 0) setSelected(index);
  }
  const current = images[Math.min(selected, images.length - 1)] ?? null;

  return (
    <div>
      <div className="relative">
        <ProductImage
          name={name}
          imageUrl={current}
          placeholder={placeholder}
          className="aspect-square w-full rounded-3xl"
          emojiClassName="text-[10rem]"
        />
        {badges}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="listbox" aria-label={t('product.gallery')}>
          {images.map((url, index) => (
            <button
              key={url}
              type="button"
              role="option"
              aria-selected={index === selected}
              aria-label={t('product.imageN', { n: index + 1 })}
              onClick={() => setSelected(index)}
              className={cn(
                'h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-slate-50 p-0 transition-colors sm:h-20 sm:w-20',
                index === selected ? 'border-brand-500' : 'border-transparent hover:border-slate-300',
              )}
            >
              <img src={mediaUrl(url)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
