import type { FormInstance } from 'antd';
import { ApiError } from './api';

/**
 * Gắn lỗi validate từ backend ({ errors: { price: "..." } }) vào các ô của antd Form.
 * `fields`: tên các ô có trên form. Trả về true nếu đã gắn được (khi đó không cần hiện thông báo chung).
 */
export function applyAntdFieldErrors(form: FormInstance, error: unknown, fields: readonly string[]) {
  if (!(error instanceof ApiError) || !error.fieldErrors) return false;
  const matched = Object.entries(error.fieldErrors)
    .filter(([name]) => fields.includes(name))
    .map(([name, message]) => ({ name, errors: [message] }));
  form.setFields(matched);
  return matched.length > 0;
}
