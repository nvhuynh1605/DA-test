import { useRef, useState } from 'react';
import { CameraOutlined, CloseOutlined, LoadingOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { mediaUrl } from '../../lib/api';
import { getErrorMessage } from '../../lib/errors';
import { reviewService } from '../../services/reviews';

export const MAX_REVIEW_IMAGES = 4;
const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  value?: string[];
  onChange?: (value: string[]) => void;
  /** Số ảnh tối đa (mặc định 4 — ảnh đánh giá) */
  max?: number;
  /** Hàm tải ảnh lên (mặc định: ảnh đánh giá) */
  upload?: (file: File) => Promise<{ url: string }>;
};

/** Ảnh kèm đánh giá: chọn ảnh => tải lên ngay (lần lượt, giữ thứ tự đã chọn), tối đa 4 ảnh */
export function ReviewImagesField({
  value = [],
  onChange,
  max = MAX_REVIEW_IMAGES,
  upload: uploadFile = reviewService.uploadImage,
}: Props) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const remaining = max - value.length - uploading;

  const upload = async (files: File[]) => {
    const accepted = files.slice(0, Math.max(0, remaining));
    if (files.length > accepted.length) {
      void message.warning(t('product.reviews.images.max', { count: max }));
    }
    let current = value;
    for (const file of accepted) {
      if (file.size > MAX_BYTES) {
        void message.error(t('product.reviews.images.tooLarge', { name: file.name }));
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const { url } = await uploadFile(file);
        current = [...current, url];
        onChange?.(current);
      } catch (error) {
        void message.error(getErrorMessage(error, t));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {value.map((url, index) => (
        <div key={url} className="relative h-16 w-16 overflow-hidden rounded-lg border border-slate-200">
          <img
            src={mediaUrl(url)}
            alt={t('product.reviews.images.alt', { index: index + 1 })}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onChange?.(value.filter((u) => u !== url))}
            aria-label={t('product.reviews.images.remove', { index: index + 1 })}
            className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[10px] text-white hover:bg-black/80"
          >
            <CloseOutlined />
          </button>
        </div>
      ))}
      {Array.from({ length: uploading }, (_, i) => (
        <div
          key={`uploading-${i}`}
          className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400"
        >
          <LoadingOutlined />
        </div>
      ))}
      {remaining > 0 && (
        <Button
          className="!h-16 !w-16 flex-col !gap-0 text-xs"
          icon={<CameraOutlined className="text-lg" />}
          onClick={() => inputRef.current?.click()}
          aria-label={t('product.reviews.images.add')}
        >
          {value.length + uploading}/{max}
        </Button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ''; // chọn lại đúng file đó vẫn kích hoạt onChange
          void upload(files);
        }}
      />
    </div>
  );
}
