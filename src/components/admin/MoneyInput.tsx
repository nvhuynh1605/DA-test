import { InputNumber, type InputNumberProps } from 'antd';
import { thousandsInput } from '../../lib/antd-form';

/** Ô nhập số tiền (đồng): phân cách hàng nghìn bằng dấu chấm, hậu tố ₫ */
export function MoneyInput(props: InputNumberProps<number>) {
  return <InputNumber<number> min={0} step={1000} className="w-full" {...thousandsInput} suffix="₫" {...props} />;
}
