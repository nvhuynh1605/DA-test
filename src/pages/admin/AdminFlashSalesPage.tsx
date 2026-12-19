import { useState } from 'react';
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons';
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
  Spin,
  Table,
  Tag,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { LoadError } from '../../components/ui/LoadError';
import { ProductImage } from '../../components/ui/ProductImage';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { flashSalePrice, formatDateTime, formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { AdminFlashSale, AdminFlashSaleSummary, FlashSalePayload, FlashSaleStatus } from '../../types';

const PAGE_SIZE = 20;
const MAX_ITEMS = 50;

const STATUS_COLOR: Record<FlashSaleStatus, string> = { ACTIVE: 'green', UPCOMING: 'blue', ENDED: 'default' };

/** 1 dòng sản phẩm đang sửa trong form */
type EditorItem = {
  productId: string;
  name: string;
  imageUrl?: string | null;
  placeholder?: string | null;
  price: number;
  stock: number;
  hasVariants: boolean;
  discountPercent: number;
  quantityLimit?: number | null;
  sold: number;
};

type FormValues = { name: string; period: [Dayjs, Dayjs] };

export function AdminFlashSalesPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<FlashSaleStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | 'new' | null>(null);

  const params = { status: status === 'ALL' ? undefined : status, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'flash-sales', params],
    queryFn: () => adminService.flashSales(params),
    placeholderData: keepPreviousData,
  });

  const afterChange = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'flash-sales'] });
    void queryClient.invalidateQueries({ queryKey: ['products'] }); // giá trên cửa hàng đổi
  };
  const end = useMutation({
    mutationFn: adminService.endFlashSale,
    onSuccess: () => {
      afterChange();
      void message.success(t('admin.flashSales.ended'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });
  const remove = useMutation({
    mutationFn: adminService.deleteFlashSale,
    onSuccess: () => {
      afterChange();
      void message.success(t('admin.flashSales.deleted'));
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.flashSales')}</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
          {t('admin.flashSales.add')}
        </Button>
      </div>

      <Segmented<FlashSaleStatus | 'ALL'>
        value={status}
        onChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
        options={[
          { value: 'ALL', label: t('admin.flashSales.all') },
          ...(['ACTIVE', 'UPCOMING', 'ENDED'] as const).map((s) => ({
            value: s,
            label: t(`admin.flashSales.status.${s}`),
          })),
        ]}
      />

      <Table<AdminFlashSaleSummary>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 820 }}
        locale={{ emptyText: <Empty description={t('admin.flashSales.empty')} /> }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: setPage,
        }}
        columns={[
          { title: t('admin.flashSales.name'), dataIndex: 'name', render: (name: string) => <b>{name}</b> },
          {
            title: t('admin.flashSales.period'),
            key: 'period',
            width: 170,
            render: (_, s) => (
              <div className="text-sm whitespace-nowrap text-slate-600">
                <div>{formatDateTime(s.startsAt, i18n.language)}</div>
                <div>→ {formatDateTime(s.endsAt, i18n.language)}</div>
              </div>
            ),
          },
          {
            title: t('admin.flashSales.statusLabel'),
            dataIndex: 'status',
            render: (value: FlashSaleStatus) => (
              <Tag color={STATUS_COLOR[value]} className="m-0">
                {t(`admin.flashSales.status.${value}`)}
              </Tag>
            ),
          },
          { title: t('admin.flashSales.products'), dataIndex: 'itemCount', align: 'right' },
          { title: t('admin.flashSales.sold'), dataIndex: 'sold', align: 'right' },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 140,
            fixed: 'right',
            render: (_, s) => (
              <div className="flex gap-1">
                <Button
                  type="text"
                  icon={s.status === 'ENDED' ? <EyeOutlined /> : <EditOutlined />}
                  onClick={() => setEditing(s.id)}
                  aria-label={`${s.status === 'ENDED' ? t('admin.flashSales.view') : t('common.actions.edit')} ${s.name}`}
                />
                {s.status === 'ACTIVE' && (
                  <Popconfirm
                    title={t('admin.flashSales.endConfirm')}
                    onConfirm={() => end.mutateAsync(s.id).catch(() => undefined)}
                    okButtonProps={{ danger: true }}
                    okText={t('admin.flashSales.end')}
                    cancelText={t('common.actions.cancel')}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<StopOutlined />}
                      aria-label={`${t('admin.flashSales.end')} ${s.name}`}
                    />
                  </Popconfirm>
                )}
                {s.sold === 0 && (
                  <Popconfirm
                    title={t('admin.flashSales.deleteConfirm')}
                    onConfirm={() => remove.mutateAsync(s.id).catch(() => undefined)}
                    okButtonProps={{ danger: true }}
                    okText={t('common.actions.delete')}
                    cancelText={t('common.actions.cancel')}
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`${t('common.actions.delete')} ${s.name}`}
                    />
                  </Popconfirm>
                )}
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <FlashSaleEditor
          id={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            afterChange();
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

/** Tải chi tiết (khi sửa) rồi mở form */
function FlashSaleEditor({ id, onClose, onSaved }: { id: string | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const detail = useQuery({
    queryKey: ['admin', 'flash-sales', 'detail', id],
    queryFn: () => adminService.flashSale(id!),
    enabled: id != null,
    gcTime: 0,
  });

  if (id != null && !detail.data) {
    return (
      <Modal open footer={null} onCancel={onClose} title={t('admin.flashSales.edit')}>
        {detail.isError ? (
          <LoadError error={detail.error} onRetry={() => void detail.refetch()} />
        ) : (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        )}
      </Modal>
    );
  }
  return <FlashSaleFormModal sale={detail.data ?? null} onClose={onClose} onSaved={onSaved} />;
}

function FlashSaleFormModal({
  sale,
  onClose,
  onSaved,
}: {
  sale: AdminFlashSale | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const readOnly = sale?.status === 'ENDED';
  const [items, setItems] = useState<EditorItem[]>(
    () =>
      sale?.items.map((i) => ({
        productId: i.productId,
        name: i.name,
        imageUrl: i.imageUrl,
        placeholder: i.placeholder,
        price: i.price,
        stock: i.stock,
        hasVariants: i.hasVariants,
        discountPercent: i.discountPercent,
        quantityLimit: i.quantityLimit,
        sold: i.sold,
      })) ?? [],
  );
  const [itemsError, setItemsError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const products = useQuery({
    queryKey: ['admin', 'products', 'picker', search],
    queryFn: () => adminService.products({ q: search || undefined, active: true, size: 10 }),
    placeholderData: keepPreviousData,
    enabled: !readOnly,
  });

  const save = useMutation({
    mutationFn: (payload: FlashSalePayload) =>
      sale ? adminService.updateFlashSale(sale.id, payload) : adminService.createFlashSale(payload),
  });

  const update = (productId: string, patch: Partial<EditorItem>) =>
    setItems((list) => list.map((i) => (i.productId === productId ? { ...i, ...patch } : i)));

  const onFinish = async ({ name, period }: FormValues) => {
    if (items.length === 0) {
      setItemsError(t('admin.flashSales.noProducts'));
      return;
    }
    const payload: FlashSalePayload = {
      name: name.trim(),
      startsAt: period[0].toISOString(),
      endsAt: period[1].toISOString(),
      items: items.map((i) => ({
        productId: i.productId,
        discountPercent: i.discountPercent,
        quantityLimit: i.quantityLimit ?? null,
      })),
    };
    try {
      await save.mutateAsync(payload);
      void message.success(t('admin.flashSales.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, ['name'])) void message.error(getErrorMessage(error, t));
    }
  };

  const required = { required: true, message: t('admin.coupons.required') };
  const chosen = new Set(items.map((i) => i.productId));

  return (
    <Modal
      open
      width={960}
      title={readOnly ? sale?.name : sale ? t('admin.flashSales.edit') : t('admin.flashSales.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={readOnly ? t('common.actions.close') : t('common.actions.cancel')}
      okButtonProps={{ hidden: readOnly }}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      {sale?.status === 'ACTIVE' && (
        <Alert type="info" showIcon className="mt-4" title={t('admin.flashSales.activeHint')} />
      )}
      <Form
        form={form}
        layout="vertical"
        className="mt-4"
        disabled={readOnly}
        onFinish={onFinish}
        initialValues={
          sale
            ? { name: sale.name, period: [dayjs(sale.startsAt), dayjs(sale.endsAt)] }
            : { period: [dayjs().add(1, 'hour').startOf('hour'), dayjs().add(3, 'hour').startOf('hour')] }
        }
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item name="name" label={t('admin.flashSales.name')} rules={[required, { max: 100 }]}>
            <Input placeholder={t('admin.flashSales.namePlaceholder')} />
          </Form.Item>
          <Form.Item
            name="period"
            label={t('admin.flashSales.period')}
            extra={t('admin.flashSales.periodHint')}
            rules={[required]}
          >
            <DatePicker.RangePicker
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              className="w-full"
              placeholder={[t('admin.flashSales.start'), t('admin.flashSales.endTime')]}
            />
          </Form.Item>
        </div>
      </Form>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 font-semibold text-slate-900">
          {t('admin.flashSales.productsCount', { count: items.length, max: MAX_ITEMS })}
        </h3>
        {!readOnly && (
          <Select
            showSearch
            className="w-full sm:w-80"
            placeholder={t('admin.flashSales.addProduct')}
            filterOption={false}
            onSearch={setSearch}
            value={null}
            loading={products.isFetching}
            disabled={items.length >= MAX_ITEMS}
            notFoundContent={products.isFetching ? <Spin size="small" /> : t('admin.flashSales.noMatch')}
            options={(products.data?.items ?? []).map((p) => ({
              value: p.id,
              disabled: chosen.has(p.id),
              label: `${p.name} · ${formatPrice(p.price)}`,
            }))}
            onChange={(productId: string) => {
              const p = products.data?.items.find((x) => x.id === productId);
              if (!p || chosen.has(p.id)) return;
              setItemsError(null);
              setItems((list) => [
                ...list,
                {
                  productId: p.id,
                  name: p.name,
                  imageUrl: p.imageUrl,
                  placeholder: p.placeholder,
                  price: p.price,
                  stock: p.stock,
                  hasVariants: p.variants.length > 0,
                  discountPercent: 20,
                  quantityLimit: null,
                  sold: 0,
                },
              ]);
            }}
          />
        )}
      </div>
      {itemsError && (
        <p role="alert" className="mb-2 text-sm text-red-500">
          {itemsError}
        </p>
      )}

      <Table<EditorItem>
        rowKey="productId"
        size="small"
        pagination={false}
        dataSource={items}
        scroll={{ x: 760 }}
        locale={{
          emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('admin.flashSales.noProducts')} />,
        }}
        columns={[
          {
            title: t('admin.flashSales.product'),
            key: 'product',
            render: (_, i) => (
              <div className="flex items-center gap-3">
                <ProductImage
                  name={i.name}
                  imageUrl={i.imageUrl}
                  placeholder={i.placeholder}
                  className="h-10 w-10 rounded-lg"
                  emojiClassName="text-xl"
                />
                <div className="min-w-0">
                  <p className="m-0 line-clamp-1 font-medium">{i.name}</p>
                  <p className="m-0 text-xs text-slate-500">
                    {i.hasVariants ? t('product.priceFrom', { value: formatPrice(i.price) }) : formatPrice(i.price)}
                    {' · '}
                    {t('admin.flashSales.stock', { count: i.stock })}
                  </p>
                </div>
              </div>
            ),
          },
          {
            title: t('admin.flashSales.discount'),
            key: 'discount',
            width: 120,
            render: (_, i) => (
              <InputNumber
                min={1}
                max={90}
                precision={0}
                value={i.discountPercent}
                suffix="%"
                disabled={readOnly}
                onChange={(v) => update(i.productId, { discountPercent: v ?? 1 })}
                aria-label={`${t('admin.flashSales.discount')}: ${i.name}`}
                className="w-24"
              />
            ),
          },
          {
            title: t('admin.flashSales.salePrice'),
            key: 'salePrice',
            width: 130,
            render: (_, i) => (
              <span className="font-semibold whitespace-nowrap text-red-600">
                {formatPrice(flashSalePrice(i.price, i.discountPercent))}
              </span>
            ),
          },
          {
            title: t('admin.flashSales.limit'),
            key: 'limit',
            width: 150,
            render: (_, i) => (
              <InputNumber
                min={Math.max(1, i.sold)}
                max={100_000}
                precision={0}
                value={i.quantityLimit ?? undefined}
                placeholder={t('admin.flashSales.unlimited')}
                disabled={readOnly}
                onChange={(v) => update(i.productId, { quantityLimit: v ?? null })}
                aria-label={`${t('admin.flashSales.limit')}: ${i.name}`}
                className="w-32"
              />
            ),
          },
          { title: t('admin.flashSales.sold'), dataIndex: 'sold', width: 80, align: 'right' },
          ...(readOnly
            ? []
            : [
                {
                  key: 'remove',
                  width: 50,
                  render: (_: unknown, i: EditorItem) => (
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => setItems((list) => list.filter((x) => x.productId !== i.productId))}
                      aria-label={`${t('common.actions.delete')}: ${i.name}`}
                    />
                  ),
                },
              ]),
        ]}
      />
    </Modal>
  );
}
