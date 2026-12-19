import { useMemo, useState } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  EnvironmentOutlined,
  ExclamationCircleOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, App, Button, Checkbox, Form, Input, Modal, Popconfirm, Skeleton, Tag, Tooltip } from 'antd';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAddresses } from '../../hooks/useAddresses';
import { applyFieldErrors, getErrorMessage } from '../../lib/errors';
import {
  createAddressSchema,
  isLegacyAddress,
  MAX_ADDRESSES,
  type AddressFormInput,
  type AddressFormValues,
} from '../../schemas/address';
import { accountService } from '../../services/account';
import type { Address } from '../../types';
import { FormField } from '../ui/FormField';
import { LoadError } from '../ui/LoadError';
import { AddressLocationFields } from './AddressLocationFields';

/** Sổ địa chỉ trên trang tài khoản: thêm, sửa, xoá, đặt mặc định */
export function AddressBook() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { data: addresses, isPending, isError, refetch } = useAddresses();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['addresses'] });

  const setDefault = useMutation({
    mutationFn: accountService.setDefaultAddress,
    onSuccess: () => {
      void refresh();
      void message.success(t('account.addresses.defaultChanged'));
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  const remove = useMutation({
    mutationFn: accountService.deleteAddress,
    onSuccess: () => {
      void refresh();
      void message.success(t('account.addresses.deleted'));
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  const count = addresses?.length ?? 0;
  const full = count >= MAX_ADDRESSES;
  const addButton = (
    <Button icon={<PlusOutlined />} onClick={() => setEditing('new')} disabled={full || isPending}>
      {t('account.addresses.add')}
    </Button>
  );

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 md:col-span-2">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t('account.addresses.title')}</h2>
          {addresses && (
            <p className="text-sm text-slate-500">{t('account.addresses.count', { count, max: MAX_ADDRESSES })}</p>
          )}
        </div>
        {full ? (
          <Tooltip title={t('account.addresses.limitReached', { max: MAX_ADDRESSES })}>{addButton}</Tooltip>
        ) : (
          addButton
        )}
      </div>

      {isPending ? (
        <Skeleton active paragraph={{ rows: 3 }} title={false} />
      ) : isError ? (
        <LoadError onRetry={() => void refetch()} />
      ) : count === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{t('account.addresses.empty')}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <li
              key={address.id}
              className={`flex flex-col gap-2 rounded-xl border p-4 ${
                address.isDefault ? 'border-brand-300 bg-brand-50/50' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-slate-900">
                  {address.recipientName}
                  <span className="font-normal text-slate-500"> · {address.phone}</span>
                </p>
                <span className="flex shrink-0 gap-1">
                  {isLegacyAddress(address) && (
                    <Tooltip title={t('account.addresses.legacyHint')}>
                      <Tag color="warning" icon={<ExclamationCircleOutlined />} className="m-0">
                        {t('account.addresses.legacy')}
                      </Tag>
                    </Tooltip>
                  )}
                  {address.isDefault && (
                    <Tag color="blue" className="m-0">
                      {t('account.addresses.default')}
                    </Tag>
                  )}
                </span>
              </div>
              <p className="flex gap-2 text-sm text-slate-600">
                <EnvironmentOutlined className="mt-1 text-slate-400" aria-hidden />
                <span>{address.address}</span>
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-1 pt-1">
                <Button
                  size="small"
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(address)}
                  aria-label={`${t('account.addresses.edit')}: ${address.address}`}
                >
                  {t('common.actions.edit')}
                </Button>
                {!address.isDefault && (
                  <Button
                    size="small"
                    type="text"
                    loading={setDefault.isPending && setDefault.variables === address.id}
                    onClick={() => setDefault.mutate(address.id)}
                  >
                    {t('account.addresses.setDefault')}
                  </Button>
                )}
                <Popconfirm
                  title={t('account.addresses.deleteConfirm')}
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove.mutateAsync(address.id)}
                >
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')}: ${address.address}`}
                  >
                    {t('common.actions.delete')}
                  </Button>
                </Popconfirm>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AddressFormModal
          address={editing === 'new' ? null : editing}
          isFirst={count === 0}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void refresh();
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}

function AddressFormModal({
  address,
  isFirst,
  onClose,
  onSaved,
}: {
  address: Address | null;
  /** Địa chỉ đầu tiên tự thành mặc định => không cần ô chọn */
  isFirst: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const schema = useMemo(() => createAddressSchema(t), [t]);

  const legacy = address != null && isLegacyAddress(address);
  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isSubmitting },
  } = useForm<AddressFormInput, unknown, AddressFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      recipientName: address?.recipientName ?? '',
      phone: address?.phone ?? '',
      provinceCode: address?.provinceCode ?? undefined,
      wardCode: address?.wardCode ?? undefined,
      // Địa chỉ cũ: giữ chữ khách đã gõ để sửa lại thành "số nhà, tên đường"
      street: address?.street ?? address?.address.slice(0, 200) ?? '',
      isDefault: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (address) await accountService.updateAddress(address.id, values);
      else await accountService.createAddress(values);
      void message.success(t('account.addresses.saved'));
      onSaved();
    } catch (error) {
      if (!applyFieldErrors(error, setError, ['recipientName', 'phone', 'provinceCode', 'wardCode', 'street'])) {
        void message.error(getErrorMessage(error, t));
      }
    }
  });

  const showDefaultOption = !isFirst && !address?.isDefault;

  return (
    <Modal
      open
      title={address ? t('account.addresses.edit') : t('account.addresses.add')}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      onOk={() => void onSubmit()}
      onCancel={onClose}
      confirmLoading={isSubmitting}
      destroyOnHidden
    >
      <form onSubmit={onSubmit} noValidate className="pt-2">
        <Form component={false} layout="vertical" requiredMark={false}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <FormField control={control} name="recipientName" label={t('checkout.recipientName')}>
              {(field) => <Input {...field} autoComplete="name" placeholder={t('auth.fields.fullNamePlaceholder')} />}
            </FormField>
            <FormField control={control} name="phone" label={t('checkout.phone')}>
              {(field) => (
                <Input {...field} type="tel" autoComplete="tel" placeholder={t('auth.fields.phonePlaceholder')} />
              )}
            </FormField>
          </div>
          {legacy && (
            <Alert
              type="warning"
              showIcon
              className="mb-4"
              title={t('checkout.legacyAddress', { address: address.address })}
            />
          )}
          <AddressLocationFields control={control} setValue={setValue} />
          {showDefaultOption && (
            <FormField control={control} name="isDefault" className="mb-0">
              {({ value, onChange, ...field }) => (
                <Checkbox {...field} checked={value} onChange={(e) => onChange(e.target.checked)}>
                  {t('account.addresses.makeDefault')}
                </Checkbox>
              )}
            </FormField>
          )}
        </Form>
        {/* Enter trong ô nhập => gửi form */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
