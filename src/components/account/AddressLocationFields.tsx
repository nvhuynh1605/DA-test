import type { ReactNode } from 'react';
import { Button, Input, Select } from 'antd';
import {
  useWatch,
  type Control,
  type FieldValues,
  type Path,
  type PathValue,
  type UseFormSetValue,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useProvinces, useWards } from '../../hooks/useLocations';
import { foldVietnamese } from '../../lib/format';
import { FormField } from '../ui/FormField';

/** Form nào dùng component này cũng phải có 3 trường này */
type LocationFields = { provinceCode?: number; wardCode?: number; street: string };

type Props<T extends FieldValues & LocationFields> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- giống FormField: form có input/output type khác nhau
  control: Control<T, any, any>;
  setValue: UseFormSetValue<T>;
  size?: 'large';
};

/** Lọc không dấu: gõ "ben thanh" ra "Phường Bến Thành" */
const filterOption = (input: string, option?: { label?: ReactNode }) =>
  foldVietnamese(String(option?.label ?? '')).includes(foldVietnamese(input));

/**
 * Tỉnh/thành → xã/phường (danh mục hành chính từ 01/07/2025, 2 cấp) + số nhà, tên đường.
 * Dùng chung cho trang thanh toán và sổ địa chỉ; đổi tỉnh thì xoá xã đã chọn.
 */
export function AddressLocationFields<T extends FieldValues & LocationFields>({ control, setValue, size }: Props<T>) {
  const { t } = useTranslation();
  const provinceName = 'provinceCode' as Path<T>;
  const wardName = 'wardCode' as Path<T>;
  const provinceCode = useWatch({ control, name: provinceName }) as number | undefined;
  const provinces = useProvinces();
  const wards = useWards(provinceCode);

  const retry = (refetch: () => unknown) => (
    <div className="py-2 text-center text-sm text-slate-500">
      {t('checkout.locationLoadError')}{' '}
      <Button type="link" size="small" className="p-0" onClick={() => void refetch()}>
        {t('common.actions.retry')}
      </Button>
    </div>
  );

  return (
    <>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <FormField control={control} name={provinceName} label={t('checkout.province')}>
          {({ value, onChange, ...field }) => (
            <Select
              {...field}
              size={size}
              value={value ?? undefined}
              onChange={(code: number) => {
                if (code === value) return;
                onChange(code);
                setValue(wardName, undefined as PathValue<T, Path<T>>);
              }}
              showSearch={{ filterOption }}
              placeholder={t('checkout.provincePlaceholder')}
              loading={provinces.isPending}
              notFoundContent={provinces.isError ? retry(provinces.refetch) : undefined}
              options={provinces.data?.map((p) => ({ value: p.code, label: p.name }))}
              aria-label={t('checkout.province')}
            />
          )}
        </FormField>
        <FormField control={control} name={wardName} label={t('checkout.ward')}>
          {({ value, ...field }) => (
            <Select
              {...field}
              size={size}
              value={value ?? undefined}
              showSearch={{ filterOption }}
              disabled={provinceCode == null}
              placeholder={provinceCode == null ? t('checkout.wardNeedsProvince') : t('checkout.wardPlaceholder')}
              loading={wards.isFetching}
              notFoundContent={wards.isError ? retry(wards.refetch) : undefined}
              options={wards.data?.map((w) => ({ value: w.code, label: w.name }))}
              aria-label={t('checkout.ward')}
            />
          )}
        </FormField>
      </div>
      <FormField control={control} name={'street' as Path<T>} label={t('checkout.street')}>
        {(field) => (
          <Input
            {...field}
            size={size}
            maxLength={200}
            autoComplete="address-line1"
            placeholder={t('checkout.streetPlaceholder')}
          />
        )}
      </FormField>
    </>
  );
}
