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

/**
 * formatter / parser cho InputNumber số tiền: hiển thị dấu chấm phân cách hàng nghìn.
 * Xoá trắng ô => trả về '' để antd hiểu là rỗng (nếu trả Number('') = 0 thì ô trống thành 0
 * và rule "bắt buộc" không còn tác dụng).
 */
export const thousandsInput = {
  formatter: (v: number | string | undefined) =>
    v === undefined || v === null || v === '' ? '' : `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
  parser: (v: string | undefined) => {
    const digits = (v ?? '').replace(/\D/g, '');
    return (digits === '' ? '' : Number(digits)) as unknown as number;
  },
};
