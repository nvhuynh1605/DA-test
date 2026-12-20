import { useState } from 'react';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tag,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { MoneyInput } from '../../components/admin/MoneyInput';
import { LoadError } from '../../components/ui/LoadError';
import { ProductImage } from '../../components/ui/ProductImage';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { AdminBundle, BundleDiscountType, BundlePayload, BundleStatus } from '../../types';

const MIN_ITEMS = 2;
const MAX_ITEMS = 4;
const MAX_PERCENT = 50;
const STATUS_COLOR: Record<BundleStatus, string> = {
  LIVE: 'green',
  SCHEDULED: 'blue',
  HIDDEN: 'default',
  EXPIRED: 'orange',
};
const LIST_KEY = ['admin', 'bundles'];

type PickedProduct = { id: string; name: string; price: number; imageUrl?: string | null; placeholder?: string | null };

type FormValues = {
  name: string;
  discountType: BundleDiscountType;
  discountValue: number;
  active: boolean;
  period?: [Dayjs | null, Dayjs | null] | null;
};

/** Giá sau giảm của 1 bộ — cùng cách tính với backend (BundleCalculator) */
function previewPrice(type: BundleDiscountType, value: number, prices: number[]) {
  const total = prices.reduce((sum, p) => sum + p, 0);
  const discount =
    type === 'PERCENT' ? prices.reduce((sum, p) => sum + Math.floor((p * value) / 100), 0) : Math.min(value, total);
  return { total, bundlePrice: total - discount };
}

export function AdminBundlesPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminBundle | 'new' | null>(null);

  const { data, isFetching, isError, error, refetch } = useQuery({ queryKey: LIST_KEY, queryFn: adminService.bundles });

  const afterChange = () => {
    void queryClient.invalidateQueries({ queryKey: LIST_KEY });
    void queryClient.invalidateQueries({ queryKey: ['products', 'bundles'] }); // trang sản phẩm
  };
  const onError = (err: unknown) => {
    void message.error(getErrorMessage(err, t));
    afterChange();
  };
  const toggle = useMutation({
    mutationFn: (b: AdminBundle) => adminService.setBundleActive(b.id, !b.active),
    onSuccess: afterChange,
    onError,
  });
  const remove = useMutation({
    mutationFn: adminService.deleteBundle,
    onSuccess: () => {
      afterChange();
      void message.success(t('admin.bundles.deleted'));
    },
    onError,
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  const period = (b: AdminBundle) => {
    if (!b.startsAt && !b.endsAt) return <span className="text-slate-400">{t('admin.bundles.always')}</span>;
    return (
      <span className="text-sm">
        {b.startsAt ? formatDateTime(b.startsAt, i18n.language) : '…'} →{' '}
        {b.endsAt ? formatDateTime(b.endsAt, i18n.language) : '…'}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.bundles')}</h1>
          <p className="m-0 text-sm text-slate-500">{t('admin.bundles.description')}</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.bundles.add')}
        </Button>
      </div>
      <Alert type="info" showIcon title={t('admin.bundles.intro')} />

      <Table<AdminBundle>
        rowKey="id"
        loading={isFetching}
        dataSource={data ?? []}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        scroll={{ x: 1000 }}
        locale={{ emptyText: <Empty description={t('admin.bundles.empty')} /> }}
        columns={[
          {
            title: t('admin.bundles.columns.name'),
            key: 'name',
            width: 320,
            render: (_, b) => (
              <div className="min-w-0">
                <p className="m-0 font-medium text-slate-900">{b.name}</p>
                <p className="m-0 text-xs text-slate-500">{b.products.map((p) => p.name).join(' + ')}</p>
              </div>
            ),
          },
          {
            title: t('admin.bundles.columns.discount'),
            key: 'discount',
            width: 110,
            render: (_, b) =>
              t(`admin.bundles.value.${b.discountType}`, {
                value: b.discountType === 'PERCENT' ? b.discountValue : formatPrice(b.discountValue),
              }),
          },
          {
            title: t('admin.bundles.columns.price'),
            key: 'price',
            width: 140,
            render: (_, b) => (
              <div>
                <p className="m-0 font-semibold text-brand-600">{formatPrice(b.bundlePrice)}</p>
                <p className="m-0 text-xs text-slate-400 line-through">{formatPrice(b.regularPrice)}</p>
              </div>
            ),
          },
          { title: t('admin.bundles.columns.schedule'), key: 'schedule', render: (_, b) => period(b) },
          {
            title: t('admin.bundles.columns.status'),
            key: 'status',
            width: 180,
            render: (_, b) => (
              <Space>
                <Switch
                  size="small"
                  checked={b.active}
                  loading={toggle.isPending && toggle.variables?.id === b.id}
                  onChange={() => toggle.mutate(b)}
                  aria-label={t('admin.bundles.toggle', { name: b.name })}
                />
                <Tag color={STATUS_COLOR[b.status]}>{t(`admin.bundles.status.${b.status}`)}</Tag>
              </Space>
            ),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 100,
            fixed: 'right',
            render: (_, b) => (
              <Space>
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(b)}
                  aria-label={`${t('admin.bundles.edit')}: ${b.name}`}
                />
                <Popconfirm
                  title={t('admin.bundles.confirmDelete')}
                  onConfirm={() => remove.mutate(b.id)}
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')}: ${b.name}`}
                  />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      {editing && (
        <BundleFormModal
          bundle={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            afterChange();
          }}
        />
      )}
    </div>
  );
}

function BundleFormModal({
  bundle,
  onClose,
  onSaved,
}: {
  bundle: AdminBundle | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const [products, setProducts] = useState<PickedProduct[]>(() => bundle?.products ?? []);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const discountType = Form.useWatch('discountType', form) ?? bundle?.discountType ?? 'PERCENT';
  const discountValue = Form.useWatch('discountValue', form) ?? 0;

  const found = useQuery({
    queryKey: ['admin', 'products', 'picker', search],
    queryFn: () => adminService.products({ q: search || undefined, active: true, size: 10 }),
    placeholderData: keepPreviousData,
  });

  const save = useMutation({
    mutationFn: (payload: BundlePayload) =>
      bundle ? adminService.updateBundle(bundle.id, payload) : adminService.createBundle(payload),
  });

  const onFinish = async (v: FormValues) => {
    if (products.length < MIN_ITEMS) {
      setProductsError(t('admin.bundles.productsRequired'));
      return;
    }
    const payload: BundlePayload = {
      name: v.name.trim(),
      discountType: v.discountType,
      discountValue: v.discountValue,
      productIds: products.map((p) => p.id),
      active: v.active,
      startsAt: v.period?.[0]?.toISOString() ?? null,
      endsAt: v.period?.[1]?.toISOString() ?? null,
    };
    try {
      await save.mutateAsync(payload);
      void message.success(t('admin.bundles.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, ['name', 'discountValue'])) void message.error(getErrorMessage(error, t));
    }
  };

  const chosen = new Set(products.map((p) => p.id));
  const preview = previewPrice(
    discountType,
    discountValue,
    products.map((p) => p.price),
  );
  const required = { required: true, message: t('admin.coupons.required') };
  const initial: FormValues = bundle
    ? {
        name: bundle.name,
        discountType: bundle.discountType,
        discountValue: bundle.discountValue,
        active: bundle.active,
        period:
          bundle.startsAt || bundle.endsAt
            ? [bundle.startsAt ? dayjs(bundle.startsAt) : null, bundle.endsAt ? dayjs(bundle.endsAt) : null]
            : null,
      }
    : { name: '', discountType: 'PERCENT', discountValue: 10, active: true, period: null };

  return (
    <Modal
      open
      width={720}
      title={bundle ? t('admin.bundles.edit') : t('admin.bundles.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" className="mt-4" initialValues={initial} onFinish={onFinish}>
        <Form.Item name="name" label={t('admin.bundles.name')} rules={[required, { max: 120 }]}>
          <Input placeholder={t('admin.bundles.namePlaceholder')} />
        </Form.Item>

        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 font-semibold text-slate-900">
            {t('admin.bundles.products', { count: products.length, max: MAX_ITEMS })}
          </h3>
          <Select
            showSearch
            className="w-full sm:w-80"
            placeholder={t('admin.bundles.addProduct')}
            aria-label={t('admin.bundles.addProduct')}
            filterOption={false}
            onSearch={setSearch}
            value={null}
            loading={found.isFetching}
            disabled={products.length >= MAX_ITEMS}
            notFoundContent={found.isFetching ? <Spin size="small" /> : t('admin.bundles.noMatch')}
            options={(found.data?.items ?? []).map((p) => ({
              value: p.id,
              disabled: chosen.has(p.id),
              label: `${p.name} · ${formatPrice(p.price)}`,
            }))}
            onChange={(id: string) => {
              const p = found.data?.items.find((x) => x.id === id);
              if (!p || chosen.has(p.id)) return;
              setProductsError(null);
              setProducts((list) => [
                ...list,
                { id: p.id, name: p.name, price: p.price, imageUrl: p.imageUrl, placeholder: p.placeholder },
              ]);
            }}
          />
        </div>
        <ul className="mb-2 space-y-2">
          {products.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2">
              <ProductImage name={p.name} imageUrl={p.imageUrl} placeholder={p.placeholder} className="h-10 w-10" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{p.name}</span>
              <span className="text-sm text-slate-600">{formatPrice(p.price)}</span>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                aria-label={t('admin.bundles.remove', { name: p.name })}
                onClick={() => setProducts((list) => list.filter((x) => x.id !== p.id))}
              />
            </li>
          ))}
        </ul>
        {productsError && (
          <p role="alert" className="mb-2 text-sm text-red-500">
            {productsError}
          </p>
        )}

        <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
          <Form.Item name="discountType" label={t('admin.bundles.discountType')}>
            <Segmented<BundleDiscountType>
              block
              options={(['PERCENT', 'AMOUNT'] as const).map((type) => ({
                value: type,
                label: t(`admin.bundles.type.${type}`),
              }))}
              onChange={(type) => form.setFieldValue('discountValue', type === 'PERCENT' ? 10 : 50_000)}
            />
          </Form.Item>
          <Form.Item
            name="discountValue"
            label={t('admin.bundles.discountValue')}
            extra={discountType === 'PERCENT' ? t('admin.bundles.percentHint') : t('admin.bundles.amountHint')}
            rules={[required]}
          >
            {discountType === 'PERCENT' ? (
              <InputNumber<number> min={1} max={MAX_PERCENT} precision={0} suffix="%" className="w-full" />
            ) : (
              <MoneyInput min={1000} />
            )}
          </Form.Item>
        </div>

        {products.length >= MIN_ITEMS && (
          <p className="mb-4 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
            {t('admin.bundles.preview')}: <span className="line-through">{formatPrice(preview.total)}</span> →{' '}
            <strong>{formatPrice(preview.bundlePrice)}</strong>
          </p>
        )}

        <div className="grid gap-x-4 sm:grid-cols-[1fr_auto]">
          <Form.Item name="period" label={t('admin.bundles.schedule')} extra={t('admin.bundles.scheduleHint')}>
            <DatePicker.RangePicker
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              className="w-full"
              allowEmpty={[true, true]}
              placeholder={[t('admin.bundles.start'), t('admin.bundles.end')]}
            />
          </Form.Item>
          <Form.Item name="active" label={t('admin.bundles.active')} valuePropName="checked">
            <Switch />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
}
