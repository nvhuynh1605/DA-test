import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Alert, App, Checkbox, Form, Input, InputNumber, Modal, Radio, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatPrice } from '../../lib/format';
import { returnService } from '../../services/returns';
import type { CreateReturnPayload, Order, ReturnableItem, ReturnReason, ReturnType } from '../../types';
import { ReviewImagesField } from '../review/ReviewImagesField';
import { ProductImage } from '../ui/ProductImage';

const MAX_RETURN_IMAGES = 6;
const REASONS: ReturnReason[] = ['DEFECTIVE', 'WRONG_ITEM', 'NOT_AS_DESCRIBED', 'CHANGED_MIND', 'OTHER'];
const FORM_FIELDS = ['description', 'bankName', 'bankAccount', 'accountHolder'] as const;

type FormValues = {
  type: ReturnType;
  reason: ReturnReason;
  description?: string;
  images: string[];
  bankName?: string;
  bankAccount?: string;
  accountHolder?: string;
};

/** Dòng hàng được chọn: số lượng + phân loại muốn đổi sang (đổi hàng) */
type Selection = Record<string, { quantity: number; exchangeVariantId?: string | null }>;

/**
 * Form gửi yêu cầu đổi trả. Số tiền hoàn dự kiến = phần khách đã trả cho các sản phẩm được chọn
 * (chia theo tỉ lệ giá trị, đã trừ giảm giá, không gồm phí ship) — giống cách backend tính.
 */
export function ReturnRequestForm({
  order,
  items,
  onClose,
  onCreated,
}: {
  order: Order;
  items: ReturnableItem[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const type = Form.useWatch('type', form) ?? 'REFUND';
  const reason = Form.useWatch('reason', form);
  const returnable = items.filter((item) => item.returnableQuantity > 0);
  // Chỉ còn 1 sản phẩm => chọn sẵn
  const [selection, setSelection] = useState<Selection>(() =>
    returnable.length === 1 ? { [returnable[0].orderItemId]: { quantity: 1 } } : {},
  );
  const [itemsError, setItemsError] = useState(false);

  const create = useMutation({
    mutationFn: (payload: CreateReturnPayload) => returnService.create(order.code, payload),
  });

  const selectedValue = returnable.reduce(
    (sum, item) => sum + (selection[item.orderItemId] ? item.unitPrice * selection[item.orderItemId].quantity : 0),
    0,
  );
  const goodsPaid = order.total - order.shippingFee;
  const estimatedRefund = order.subtotal > 0 ? Math.floor((goodsPaid * selectedValue) / order.subtotal) : 0;

  const toggle = (item: ReturnableItem, checked: boolean) => {
    setItemsError(false);
    setSelection((current) => {
      const next = { ...current };
      if (checked) next[item.orderItemId] = { quantity: 1 };
      else delete next[item.orderItemId];
      return next;
    });
  };

  const update = (id: string, patch: Partial<Selection[string]>) =>
    setSelection((current) => ({ ...current, [id]: { ...current[id], ...patch } }));

  const onFinish = async (values: FormValues) => {
    const chosen = Object.entries(selection);
    if (chosen.length === 0) {
      setItemsError(true);
      return;
    }
    const refund = values.type === 'REFUND';
    try {
      await create.mutateAsync({
        type: values.type,
        reason: values.reason,
        description: values.description?.trim() || undefined,
        images: values.images ?? [],
        items: chosen.map(([orderItemId, line]) => ({
          orderItemId,
          quantity: line.quantity,
          exchangeVariantId: refund ? null : (line.exchangeVariantId ?? null),
        })),
        bankName: refund ? values.bankName?.trim() : undefined,
        bankAccount: refund ? values.bankAccount?.replace(/\s/g, '') : undefined,
        accountHolder: refund ? values.accountHolder?.trim() : undefined,
      });
      onCreated();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, FORM_FIELDS)) void message.error(getErrorMessage(error, t));
    }
  };

  return (
    <Modal
      open
      width={640}
      title={t('returns.formTitle', { code: order.code })}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('returns.submit')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={create.isPending}
      destroyOnHidden
    >
      <Form<FormValues>
        form={form}
        layout="vertical"
        requiredMark="optional"
        className="mt-4"
        initialValues={{ type: 'REFUND', images: [] }}
        onFinish={(values) => void onFinish(values)}
      >
        <Form.Item name="type" label={t('returns.type.label')} rules={[{ required: true }]}>
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            options={(['REFUND', 'EXCHANGE'] as const).map((value) => ({
              value,
              label: t(`returns.type.${value}`),
            }))}
          />
        </Form.Item>

        <fieldset className="mb-6">
          <legend className="mb-2 font-medium text-slate-800">{t('returns.items')}</legend>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {returnable.map((item) => {
              const line = selection[item.orderItemId];
              return (
                <li key={item.orderItemId} className="flex flex-wrap items-center gap-3 p-3">
                  <Checkbox
                    checked={Boolean(line)}
                    onChange={(e) => toggle(item, e.target.checked)}
                    aria-label={item.productName}
                  />
                  <ProductImage
                    name={item.productName}
                    imageUrl={item.imageUrl}
                    placeholder={item.placeholder}
                    className="h-12 w-12"
                    emojiClassName="text-2xl"
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="line-clamp-1 font-medium text-slate-800">{item.productName}</p>
                    <p className="text-slate-500">
                      {item.variantName && `${item.variantName} · `}
                      {formatPrice(item.unitPrice)} ·{' '}
                      {t('returns.returnable', { count: item.returnableQuantity, total: item.quantity })}
                    </p>
                  </div>
                  {line && (
                    <div className="flex w-full flex-wrap items-center gap-2 pl-8 sm:w-auto sm:pl-0">
                      <InputNumber
                        min={1}
                        max={item.returnableQuantity}
                        value={line.quantity}
                        onChange={(value) => update(item.orderItemId, { quantity: value ?? 1 })}
                        aria-label={`${t('product.quantity')}: ${item.productName}`}
                        className="w-20"
                      />
                      {type === 'EXCHANGE' && item.exchangeOptions.length > 0 && (
                        <Select
                          className="min-w-36"
                          value={line.exchangeVariantId ?? item.variantId ?? undefined}
                          onChange={(value: string) => update(item.orderItemId, { exchangeVariantId: value })}
                          aria-label={t('returns.exchangeVariant')}
                          options={item.exchangeOptions.map((option) => ({
                            value: option.id,
                            label: option.name,
                            disabled: option.id !== item.variantId && option.stock < line.quantity,
                          }))}
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {itemsError && (
            <p role="alert" className="mt-1 text-sm text-red-500">
              {t('returns.selectItems')}
            </p>
          )}
        </fieldset>

        <Form.Item
          name="reason"
          label={t('returns.reason.label')}
          rules={[{ required: true, message: t('returns.reasonRequired') }]}
        >
          <Select options={REASONS.map((value) => ({ value, label: t(`returns.reason.${value}`) }))} />
        </Form.Item>
        <Form.Item
          name="description"
          label={t('returns.description')}
          rules={[
            { required: reason === 'OTHER', whitespace: true, message: t('returns.descriptionRequired') },
            { max: 1000 },
          ]}
        >
          <Input.TextArea rows={3} maxLength={1000} showCount placeholder={t('returns.descriptionPlaceholder')} />
        </Form.Item>
        <Form.Item name="images" label={t('returns.images', { count: MAX_RETURN_IMAGES })}>
          <ReviewImagesField max={MAX_RETURN_IMAGES} upload={returnService.uploadImage} />
        </Form.Item>

        {type === 'REFUND' ? (
          <>
            <Alert
              type="info"
              showIcon
              className="mb-4"
              title={t('returns.estimatedRefund', { value: formatPrice(estimatedRefund) })}
              description={t('returns.refundNote')}
            />
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Form.Item
                name="bankName"
                label={t('returns.bank.name')}
                rules={[{ required: true, whitespace: true, message: t('returns.bank.required') }, { max: 100 }]}
              >
                <Input placeholder="Vietcombank" />
              </Form.Item>
              <Form.Item
                name="bankAccount"
                label={t('returns.bank.account')}
                rules={[
                  { required: true, message: t('returns.bank.required') },
                  { pattern: /^[0-9\s]{6,24}$/, message: t('returns.bank.accountInvalid') },
                ]}
              >
                <Input inputMode="numeric" />
              </Form.Item>
            </div>
            <Form.Item
              name="accountHolder"
              label={t('returns.bank.holder')}
              rules={[{ required: true, whitespace: true, message: t('returns.bank.required') }, { max: 100 }]}
            >
              <Input placeholder="NGUYEN VAN A" />
            </Form.Item>
          </>
        ) : (
          <Alert type="info" showIcon title={t('returns.exchangeNote')} />
        )}
      </Form>
    </Modal>
  );
}
