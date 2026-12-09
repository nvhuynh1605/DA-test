import type { TFunction } from 'i18next';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from './api';

/** Lấy thông báo lỗi hiển thị cho người dùng: ưu tiên message từ backend, nếu không thì dùng câu chung. */
export function getErrorMessage(error: unknown, t: TFunction) {
  if (error instanceof ApiError && error.message) return error.message;
  return t('auth.error');
}

/**
 * Gắn lỗi validate từ backend ({ errors: { phone: "..." } }) vào đúng ô của form react-hook-form.
 * Trả về true nếu đã gắn được ít nhất 1 lỗi (khi đó không cần hiện thông báo chung).
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Path<T>[],
) {
  if (!(error instanceof ApiError) || !error.fieldErrors) return false;
  let applied = false;
  for (const [field, message] of Object.entries(error.fieldErrors)) {
    if ((fields as string[]).includes(field)) {
      setError(field as Path<T>, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
}
