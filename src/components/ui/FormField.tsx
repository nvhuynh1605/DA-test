import type { ReactElement, ReactNode } from 'react';
import { Form } from 'antd';
import { Controller, type Control, type ControllerRenderProps, type FieldValues, type Path } from 'react-hook-form';

type FormFieldProps<T extends FieldValues, TName extends Path<T>> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- cho phép form có input/output type khác nhau (zod transform)
  control: Control<T, any, any>;
  name: TName;
  label?: ReactNode;
  className?: string;
  /** Render input antd. `field` đã có sẵn value/onChange/onBlur/ref/id, đúng kiểu của field `name` */
  children: (field: ControllerRenderProps<T, TName> & { id: string }) => ReactElement;
};

/**
 * Cầu nối react-hook-form + antd:
 * - RHF + zod lo state & validate
 * - antd Form.Item lo hiển thị label và thông báo lỗi
 * Dùng bên trong <Form component={false} layout="vertical"> để nhận layout của antd.
 */
export function FormField<T extends FieldValues, TName extends Path<T>>({
  control,
  name,
  label,
  className,
  children,
}: FormFieldProps<T, TName>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Form.Item
          label={label}
          htmlFor={name}
          className={className}
          validateStatus={fieldState.error ? 'error' : undefined}
          help={fieldState.error?.message}
        >
          {children({ ...field, id: name })}
        </Form.Item>
      )}
    />
  );
}
