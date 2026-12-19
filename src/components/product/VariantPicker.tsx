import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import type { ProductVariant } from '../../types';

type VariantPickerProps = {
  /** Tên thuộc tính, vd: ["Màu sắc", "Kích cỡ"] */
  options: string[];
  variants: ProductVariant[];
  /** Giá trị đang chọn của từng thuộc tính (null = chưa chọn) */
  selection: (string | null)[];
  onChange: (selection: (string | null)[]) => void;
  /** Hiện lỗi "vui lòng chọn" (sau khi bấm thêm vào giỏ mà chưa chọn đủ) */
  showError?: boolean;
};

/** Các giá trị của thuộc tính thứ index, theo thứ tự xuất hiện trong danh sách biến thể */
function valuesOf(variants: ProductVariant[], index: number) {
  return [...new Set(variants.map((v) => v.options[index]).filter((v): v is string => Boolean(v)))];
}

/**
 * Chọn phân loại: mỗi thuộc tính 1 hàng nút; bấm lại giá trị đang chọn để bỏ chọn.
 * Giá trị hết hàng (với các lựa chọn khác đang giữ) bị gạch nhưng vẫn chọn được — để đăng ký "Báo khi có hàng";
 * tổ hợp không tồn tại thì không bấm được.
 */
export function VariantPicker({ options, variants, selection, onChange, showError }: VariantPickerProps) {
  const { t } = useTranslation();
  const missing = options.filter((_, i) => !selection[i]);

  return (
    <div className="mb-6 space-y-4">
      {options.map((option, index) => {
        // Biến thể còn khớp với các thuộc tính KHÁC đang chọn
        const candidates = variants.filter((v) =>
          v.options.every((value, i) => i === index || !selection[i] || selection[i] === value),
        );
        return (
          <fieldset key={option}>
            <legend className="mb-2 font-medium text-slate-700">
              {option}
              {selection[index] && <span className="ml-2 font-normal text-slate-500">{selection[index]}</span>}
            </legend>
            <div className="flex flex-wrap gap-2">
              {valuesOf(variants, index).map((value) => {
                const exists = candidates.some((v) => v.options[index] === value);
                const available = candidates.some((v) => v.options[index] === value && v.stock > 0);
                const active = selection[index] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    disabled={!exists && !active}
                    title={exists && !available ? t('product.outOfStock') : undefined}
                    onClick={() =>
                      // Dựng theo số thuộc tính (selection ban đầu có thể là mảng rỗng)
                      onChange(options.map((_, i) => (i === index ? (active ? null : value) : (selection[i] ?? null))))
                    }
                    className={cn(
                      'min-w-12 cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition',
                      active
                        ? 'border-brand-500 bg-brand-50 font-medium text-brand-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300',
                      !available && !active && 'border-dashed text-slate-400 line-through',
                      !exists && !active && 'cursor-not-allowed opacity-50 hover:border-slate-200',
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {showError && missing.length > 0 && (
        <p role="alert" className="text-sm font-medium text-red-500">
          {t('product.selectOptions', { options: missing.join(', ') })}
        </p>
      )}
    </div>
  );
}
