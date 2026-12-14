import { mediaUrl } from '../../lib/api';
import { cn } from '../../lib/cn';

type ProductImageProps = {
  name: string;
  imageUrl?: string | null;
  placeholder?: string | null;
  className?: string;
  /** Cỡ chữ của emoji khi chưa có ảnh, vd: "text-3xl" */
  emojiClassName?: string;
};

/** Ảnh sản phẩm; chưa có ảnh thì hiện emoji trên nền xanh nhạt */
export function ProductImage({
  name,
  imageUrl,
  placeholder,
  className,
  emojiClassName = 'text-3xl',
}: ProductImageProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-50 to-brand-100',
        className,
      )}
    >
      {imageUrl ? (
        <img src={mediaUrl(imageUrl)} alt={name} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden className={emojiClassName}>
          {placeholder ?? '📦'}
        </span>
      )}
    </div>
  );
}
