import type { TFunction } from 'i18next';
import { ApiError } from './api';

/** Lấy thông báo lỗi hiển thị cho người dùng: ưu tiên message từ backend, nếu không thì dùng câu chung. */
export function getErrorMessage(error: unknown, t: TFunction) {
  if (error instanceof ApiError && error.message) return error.message;
  return t('auth.error');
}
