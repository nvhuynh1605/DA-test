import { useState } from 'react';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Switch,
  Table,
  Tag,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { AdminCoupon, AdminCouponPayload, CouponStatus, DiscountType } from '../../types';

const PAGE_SIZE = 20;

const STATUS_COLOR: Record<CouponStatus, string> = {
  ACTIVE: 'green',
  SCHEDULED: 'blue',
  EXPIRED: 'default',
  EXHAUSTED: 'orange',
  DISABLED: 'default',
};

const FORM_FIELDS = [
  'code',
  'description',
  'discountType',
  'discountValue',
  'maxDiscount',
  'minOrderAmount',
  'usageLimit',
  'firstOrderOnly',
  'oncePerUser',
  'active',
  'collectible',
  'minTier',
];

/** Giá trị trên form: thời gian áp dụng là 1 khoảng ngày (Dayjs) thay vì 2 chuỗi ISO */
type CouponFormValues = Omit<AdminCouponPayload, 'startsAt' | 'expiresAt'> & {
  validity?: [Dayjs | null, Dayjs | null] | null;
};

const thousands = {
  formatter: (v: number | string | undefined) =>
    v === undefined || v === null || v === '' ? '' : `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
  parser: (v: string | undefined) => Number((v ?? '').replace(/\./g, '')),
};

export function AdminCouponsPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<{ q?: string; page: number }>({ page: 1 });
  const [editing, setEditing] = useState<AdminCoupon | 'new' | null>(null);

  const params = { ...filters, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'coupons', params],
    queryFn: () => adminService.coupons(params),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: adminService.deleteCoupon,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      void message.success(t('admin.coupons.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const discountText = (c: AdminCoupon) =>
    c.discountType === 'PERCENT' ? `${c.discountValue}%` : formatPrice(c.discountValue);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.coupons')}</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.coupons.add')}
        </Button>
      </div>

      <Input.Search
        allowClear
        placeholder={t('admin.coupons.searchPlaceholder')}
        onSearch={(q) => setFilters({ q: q.trim() || undefined, page: 1 })}
        className="max-w-xs"
      />

      <Table<AdminCoupon>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 960 }}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          {
            title: t('admin.coupons.code'),
            key: 'code',
            render: (_, c) => (
              <>
                <code className="font-semibold text-slate-900">{c.code}</code>
                {c.description && <p className="max-w-64 text-xs text-slate-500">{c.description}</p>}
              </>
            ),
          },
          {
            title: t('admin.coupons.discount'),
            key: 'discount',
            render: (_, c) => (
              <>
                <p className="font-medium">{discountText(c)}</p>
                {c.maxDiscount && (
                  <p className="text-xs text-slate-500">
                    {t('admin.coupons.upTo', { value: formatPrice(c.maxDiscount) })}
                  </p>
                )}
              </>
            ),
          },
          {
            title: t('admin.coupons.conditions'),
            key: 'conditions',
            render: (_, c) => (
              <ul className="space-y-0.5 text-xs text-slate-600">
                {c.minOrderAmount > 0 && (
                  <li>{t('admin.coupons.minOrder', { value: formatPrice(c.minOrderAmount) })}</li>
                )}
                {c.firstOrderOnly && <li>{t('admin.coupons.firstOrderOnly')}</li>}
                {c.oncePerUser && <li>{t('admin.coupons.oncePerUser')}</li>}
                {c.minTier && <li>{t('admin.coupons.tierOnly', { tier: t(`tier.name.${c.minTier}`) })}</li>}
                {c.collectible && <li className="font-medium text-brand-600">{t('admin.coupons.inWallet')}</li>}
                {c.minOrderAmount === 0 && !c.firstOrderOnly && !c.oncePerUser && !c.minTier && !c.collectible && (
                  <li>—</li>
                )}
              </ul>
            ),
          },
          {
            title: t('admin.coupons.usage'),
            key: 'usage',
            align: 'right',
            render: (_, c) => (
              <span className="whitespace-nowrap">
                {c.usedCount} / {c.usageLimit ?? <span className="text-slate-500">{t('admin.coupons.unlimited')}</span>}
              </span>
            ),
          },
          {
            title: t('admin.coupons.validity'),
            key: 'validity',
            render: (_, c) =>
              !c.startsAt && !c.expiresAt ? (
                <span className="text-xs text-slate-500">{t('admin.coupons.noTimeLimit')}</span>
              ) : (
                <ul className="space-y-0.5 text-xs whitespace-nowrap text-slate-600">
                  {c.startsAt && (
                    <li>{t('admin.coupons.from', { date: formatDateTime(c.startsAt, i18n.language) })}</li>
                  )}
                  {c.expiresAt && (
                    <li>{t('admin.coupons.until', { date: formatDateTime(c.expiresAt, i18n.language) })}</li>
                  )}
                </ul>
              ),
          },
          {
            title: t('admin.coupons.statusLabel'),
            dataIndex: 'status',
            render: (status: CouponStatus) => (
              <Tag color={STATUS_COLOR[status]} className="m-0">
                {t(`admin.coupons.status.${status}`)}
              </Tag>
            ),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 110,
            fixed: 'right',
            render: (_, c) => (
              <div className="flex gap-1">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(c)}
                  aria-label={`${t('common.actions.edit')} ${c.code}`}
                />
                <Popconfirm
                  title={t('admin.coupons.deleteConfirm')}
                  onConfirm={() => remove.mutateAsync(c.id).catch(() => undefined)}
                  okButtonProps={{ danger: true }}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')} ${c.code}`}
                  />
                </Popconfirm>
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <CouponFormModal
          coupon={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function CouponFormModal({
  coupon,
  onClose,
  onSaved,
}: {
  coupon: AdminCoupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<CouponFormValues>();
  const discountType = Form.useWatch('discountType', form) ?? coupon?.discountType ?? 'PERCENT';

  const save = useMutation({
    mutationFn: (payload: AdminCouponPayload) =>
      coupon ? adminService.updateCoupon(coupon.id, payload) : adminService.createCoupon(payload),
  });

  const onFinish = async ({ validity, ...values }: CouponFormValues) => {
    const payload: AdminCouponPayload = {
      ...values,
      code: values.code.trim().toUpperCase(),
      description: values.description?.trim() || null,
      maxDiscount: values.discountType === 'PERCENT' ? (values.maxDiscount ?? null) : null,
      minOrderAmount: values.minOrderAmount ?? 0,
      usageLimit: values.usageLimit ?? null,
      minTier: values.minTier ?? null,
      startsAt: validity?.[0]?.toISOString() ?? null,
      expiresAt: validity?.[1]?.toISOString() ?? null,
    };
    try {
      await save.mutateAsync(payload);
      void message.success(t('admin.coupons.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, FORM_FIELDS)) void message.error(getErrorMessage(error, t));
    }
  };

  const initialValues: Partial<CouponFormValues> = coupon
    ? {
        code: coupon.code,
        description: coupon.description ?? undefined,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        maxDiscount: coupon.maxDiscount ?? undefined,
        minOrderAmount: coupon.minOrderAmount,
        usageLimit: coupon.usageLimit ?? undefined,
        firstOrderOnly: coupon.firstOrderOnly,
        oncePerUser: coupon.oncePerUser,
        active: coupon.active,
        collectible: coupon.collectible,
        minTier: coupon.minTier ?? undefined,
        validity:
          coupon.startsAt || coupon.expiresAt
            ? [coupon.startsAt ? dayjs(coupon.startsAt) : null, coupon.expiresAt ? dayjs(coupon.expiresAt) : null]
            : undefined,
      }
    : {
        discountType: 'PERCENT',
        minOrderAmount: 0,
        firstOrderOnly: false,
        oncePerUser: true,
        active: true,
        collectible: false,
      };

  const required = { required: true, message: t('admin.coupons.required') };

  return (
    <Modal
      open
      width={640}
      title={coupon ? t('admin.coupons.edit') : t('admin.coupons.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark="optional"
        className="mt-4"
        onFinish={onFinish}
        initialValues={initialValues}
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item
            name="code"
            label={t('admin.coupons.code')}
            extra={t('admin.coupons.codeHint')}
            normalize={(v: string) => v.toUpperCase().replace(/\s/g, '')}
            rules={[required, { min: 3, max: 50 }, { pattern: /^[A-Z0-9_-]+$/, message: t('admin.coupons.codeHint') }]}
          >
            <Input className="font-mono" placeholder="TET2027" />
          </Form.Item>
          <Form.Item name="discountType" label={t('admin.coupons.discountType')} rules={[required]}>
            <Segmented<DiscountType>
              block
              options={[
                { value: 'PERCENT', label: t('admin.coupons.type.PERCENT') },
                { value: 'FIXED', label: t('admin.coupons.type.FIXED') },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="discountValue"
            label={t('admin.coupons.discount')}
            rules={[
              required,
              discountType === 'PERCENT'
                ? { type: 'number', min: 1, max: 100, message: t('admin.coupons.percentRange') }
                : { type: 'number', min: 1 },
            ]}
          >
            {discountType === 'PERCENT' ? (
              <InputNumber<number> min={1} max={100} className="w-full" suffix="%" />
            ) : (
              <InputNumber<number> min={1} step={1000} className="w-full" suffix="₫" {...thousands} />
            )}
          </Form.Item>
          {discountType === 'PERCENT' ? (
            <Form.Item
              name="maxDiscount"
              label={t('admin.coupons.maxDiscount')}
              extra={t('admin.coupons.maxDiscountHint')}
            >
              <InputNumber<number> min={1} step={1000} className="w-full" suffix="₫" {...thousands} />
            </Form.Item>
          ) : (
            <div className="hidden sm:block" />
          )}

          <Form.Item name="minOrderAmount" label={t('admin.coupons.minOrderAmount')}>
            <InputNumber<number> min={0} step={1000} className="w-full" suffix="₫" {...thousands} />
          </Form.Item>
          <Form.Item name="usageLimit" label={t('admin.coupons.usageLimit')} extra={t('admin.coupons.usageLimitHint')}>
            <InputNumber<number> min={1} max={1_000_000} className="w-full" />
          </Form.Item>
        </div>

        <Form.Item name="validity" label={t('admin.coupons.validity')} extra={t('admin.coupons.validityHint')}>
          <DatePicker.RangePicker
            showTime={{ format: 'HH:mm' }}
            format="DD/MM/YYYY HH:mm"
            allowEmpty={[true, true]}
            placeholder={[t('admin.coupons.startsAt'), t('admin.coupons.expiresAt')]}
            className="w-full"
          />
        </Form.Item>

        <Form.Item name="description" label={t('admin.coupons.description')} rules={[{ max: 255 }]}>
          <Input.TextArea rows={2} showCount maxLength={255} placeholder={t('admin.coupons.descriptionPlaceholder')} />
        </Form.Item>

        <Form.Item name="minTier" label={t('admin.coupons.minTier')} extra={t('admin.coupons.minTierHint')}>
          <Select
            allowClear
            placeholder={t('admin.coupons.minTierAny')}
            options={(['SILVER', 'GOLD'] as const).map((tier) => ({
              value: tier,
              label: t('admin.coupons.tierOnly', { tier: t(`tier.name.${tier}`) }),
            }))}
          />
        </Form.Item>

        <div className="flex flex-col gap-1">
          <Form.Item name="collectible" valuePropName="checked" noStyle>
            <Checkbox>{t('admin.coupons.collectible')}</Checkbox>
          </Form.Item>
          <Form.Item name="firstOrderOnly" valuePropName="checked" noStyle>
            <Checkbox>{t('admin.coupons.firstOrderOnly')}</Checkbox>
          </Form.Item>
          <Form.Item name="oncePerUser" valuePropName="checked" noStyle>
            <Checkbox>{t('admin.coupons.oncePerUser')}</Checkbox>
          </Form.Item>
          <label className="mt-3 flex items-center gap-2">
            <Form.Item name="active" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
            {t('admin.coupons.activeLabel')}
          </label>
        </div>
      </Form>
    </Modal>
  );
}
