import { useEffect, useState } from 'react';
import { DeleteOutlined, HistoryOutlined, PlusOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App,
  Button,
  Checkbox,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Segmented,
  Select,
  Skeleton,
  Table,
  Tag,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { MoneyInput } from '../../components/admin/MoneyInput';
import { LoadError } from '../../components/ui/LoadError';
import { ProductImage } from '../../components/ui/ProductImage';
import { getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { inventoryService } from '../../services/inventory';
import type { StockMovement, StockMovementType, StockReceipt, StockUnit } from '../../types';

const PAGE_SIZE = 20;
type Tab = 'stock' | 'receipts' | 'movements';
const TABS: Tab[] = ['stock', 'receipts', 'movements'];
const MOVEMENT_TYPES: StockMovementType[] = [
  'RECEIPT',
  'SALE',
  'CANCEL',
  'RETURN',
  'EXCHANGE',
  'ADJUSTMENT',
  'INITIAL',
];
const TYPE_COLOR: Record<StockMovementType, string> = {
  INITIAL: 'default',
  RECEIPT: 'green',
  SALE: 'blue',
  CANCEL: 'cyan',
  RETURN: 'purple',
  EXCHANGE: 'magenta',
  ADJUSTMENT: 'orange',
};

const unitKey = (u: { productId: string; variantId?: string | null }) => `${u.productId}:${u.variantId ?? ''}`;

function useParamsUpdater() {
  const [params, setParams] = useSearchParams();
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };
  return [params, update] as const;
}

/**
 * Kho hàng: tồn kho theo sản phẩm / phân loại (kiểm kê), phiếu nhập kho, lịch sử biến động.
 * Bộ lọc nằm trên URL: ?tab=&q=&low=1&page= · ?tab=receipts&code= · ?tab=movements&productId=&pname=&type=&ref=
 */
export function AdminInventoryPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((x) => x === params.get('tab')) ?? 'stock';
  const [receiptOpen, setReceiptOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.inventory')}</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setReceiptOpen(true)}>
          {t('admin.inventory.receipt.create')}
        </Button>
      </div>
      <Segmented<Tab>
        value={tab}
        // Đổi tab thì bỏ hết bộ lọc của tab cũ
        onChange={(value) => setParams(value === 'stock' ? {} : { tab: value })}
        options={TABS.map((value) => ({ value, label: t(`admin.inventory.tabs.${value}`) }))}
      />
      {tab === 'stock' && <StockTab />}
      {tab === 'receipts' && <ReceiptsTab />}
      {tab === 'movements' && <MovementsTab />}
      <ReceiptDrawer
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        onCreated={(code) => setParams({ tab: 'receipts', code })}
      />
    </div>
  );
}

// ------------------------------------------------------------------ Tồn kho

function StockTab() {
  const { t } = useTranslation();
  const [params, update] = useParamsUpdater();
  const keyword = params.get('q') ?? undefined;
  const lowOnly = params.get('low') === '1';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [adjusting, setAdjusting] = useState<StockUnit | null>(null);

  const search = { keyword, lowOnly, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'inventory', 'units', search],
    queryFn: () => inventoryService.units(search),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <Input.Search
          allowClear
          defaultValue={keyword}
          placeholder={t('admin.inventory.searchPlaceholder')}
          onSearch={(value) => update({ q: value.trim() || null, page: null })}
          className="max-w-xs"
        />
        <Checkbox checked={lowOnly} onChange={(e) => update({ low: e.target.checked ? '1' : null, page: null })}>
          {t('admin.inventory.lowOnly')}
        </Checkbox>
      </div>
      <Table<StockUnit>
        rowKey={unitKey}
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 820 }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('admin.inventory.product'),
            key: 'product',
            render: (_, u) => <UnitLabel unit={u} />,
          },
          {
            title: t('admin.inventory.stock'),
            dataIndex: 'stock',
            width: 150,
            render: (stock: number, u) => (
              <span className="flex items-center gap-2">
                <span className={u.low ? 'font-semibold text-red-500' : undefined}>{stock}</span>
                {u.low && (
                  <Tag color={stock === 0 ? 'red' : 'orange'} className="m-0">
                    {stock === 0 ? t('admin.inventory.out') : t('admin.inventory.low')}
                  </Tag>
                )}
              </span>
            ),
          },
          { title: t('admin.inventory.threshold'), dataIndex: 'threshold', width: 110 },
          {
            title: t('admin.inventory.cost'),
            dataIndex: 'costPrice',
            width: 140,
            render: (cost?: number | null) =>
              cost == null ? <span className="text-slate-400">{t('admin.inventory.noCost')}</span> : formatPrice(cost),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 200,
            render: (_, u) => (
              <div className="flex gap-1">
                <Button
                  size="small"
                  onClick={() => setAdjusting(u)}
                  aria-label={`${t('admin.inventory.adjust')}: ${unitName(u)}`}
                >
                  {t('admin.inventory.adjust')}
                </Button>
                <Button
                  size="small"
                  type="text"
                  icon={<HistoryOutlined />}
                  onClick={() =>
                    update({
                      tab: 'movements',
                      productId: u.productId,
                      pname: u.productName,
                      q: null,
                      low: null,
                      page: null,
                    })
                  }
                >
                  {t('admin.inventory.history')}
                </Button>
              </div>
            ),
          },
        ]}
      />
      <AdjustModal unit={adjusting} onClose={() => setAdjusting(null)} />
    </>
  );
}

const unitName = (u: { productName: string; variantName?: string | null }) =>
  u.variantName ? `${u.productName} — ${u.variantName}` : u.productName;

function UnitLabel({ unit: u }: { unit: StockUnit }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <ProductImage
        name={u.productName}
        imageUrl={u.imageUrl}
        placeholder={u.placeholder}
        className="h-10 w-10"
        emojiClassName="text-xl"
      />
      <div className="min-w-0">
        <p className="line-clamp-1 font-medium">{u.productName}</p>
        <p className="text-xs text-slate-500">
          {u.variantName}
          {!u.active && (
            <Tag className="ml-1" color="default">
              {t('admin.inventory.inactive')}
            </Tag>
          )}
        </p>
      </div>
    </div>
  );
}

function AdjustModal({ unit, onClose }: { unit: StockUnit | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<{ newStock: number; costPrice?: number | null; note: string }>();
  const newStock = Form.useWatch('newStock', form);
  const save = useMutation({
    mutationFn: (values: { newStock: number; costPrice?: number | null; note: string }) =>
      inventoryService.adjust({ productId: unit!.productId, variantId: unit!.variantId ?? null, ...values }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void message.success(t('admin.inventory.adjusted'));
      onClose();
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });
  const diff = unit && typeof newStock === 'number' ? newStock - unit.stock : 0;

  return (
    <Modal
      open={unit != null}
      title={t('admin.inventory.adjustTitle')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      destroyOnHidden
    >
      {unit && (
        <Form
          form={form}
          layout="vertical"
          initialValues={{ newStock: unit.stock }}
          onFinish={(values) =>
            save.mutate({ ...values, costPrice: values.costPrice ?? null, note: values.note.trim() })
          }
        >
          <div className="mb-4 rounded-xl bg-slate-50 p-3">
            <UnitLabel unit={unit} />
            <p className="mt-2 text-sm text-slate-600">
              {t('admin.inventory.currentStock', { count: unit.stock })}
              {unit.costPrice != null && ` · ${t('admin.inventory.cost')}: ${formatPrice(unit.costPrice)}`}
            </p>
          </div>
          <Form.Item
            name="newStock"
            label={t('admin.inventory.newStock')}
            rules={[{ required: true, message: t('admin.inventory.newStockRequired') }]}
            extra={
              diff !== 0 && (
                <span className={diff > 0 ? 'text-emerald-600' : 'text-red-500'}>
                  {t('admin.inventory.diff', { diff: diff > 0 ? `+${diff}` : diff })}
                </span>
              )
            }
          >
            <InputNumber min={0} max={1_000_000} className="w-full" autoFocus />
          </Form.Item>
          <Form.Item name="costPrice" label={t('admin.inventory.costOptional')} extra={t('admin.inventory.costHint')}>
            <MoneyInput placeholder={unit.costPrice != null ? formatPrice(unit.costPrice) : undefined} />
          </Form.Item>
          <Form.Item
            name="note"
            label={t('admin.inventory.reason')}
            rules={[{ required: true, whitespace: true, message: t('admin.inventory.reasonRequired') }, { max: 300 }]}
          >
            <Input.TextArea rows={2} placeholder={t('admin.inventory.reasonPlaceholder')} />
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------ Phiếu nhập

function ReceiptsTab() {
  const { t, i18n } = useTranslation();
  const [params, update] = useParamsUpdater();
  const keyword = params.get('q') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const openCode = params.get('code');

  const search = { keyword, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'inventory', 'receipts', search],
    queryFn: () => inventoryService.receipts(search),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <Input.Search
        allowClear
        defaultValue={keyword}
        placeholder={t('admin.inventory.receipt.search')}
        onSearch={(value) => update({ q: value.trim() || null, page: null })}
        className="max-w-xs"
      />
      <Table<StockReceipt>
        rowKey="code"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 760 }}
        locale={{ emptyText: t('admin.inventory.receipt.empty') }}
        onRow={(r) => ({ onClick: () => update({ code: r.code }), className: 'cursor-pointer' })}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('admin.inventory.receipt.code'),
            dataIndex: 'code',
            render: (code: string) => <span className="font-medium text-brand-600">{code}</span>,
          },
          {
            title: t('admin.inventory.receipt.supplier'),
            dataIndex: 'supplier',
            render: (s?: string | null) => s ?? <span className="text-slate-400">—</span>,
          },
          { title: t('admin.inventory.receipt.totalQuantity'), dataIndex: 'totalQuantity', width: 120 },
          {
            title: t('admin.inventory.receipt.total'),
            dataIndex: 'totalCost',
            width: 150,
            render: (v: number) => formatPrice(v),
          },
          {
            title: t('admin.inventory.receipt.createdAt'),
            key: 'createdAt',
            width: 200,
            render: (_, r) => (
              <>
                <p>{formatDateTime(r.createdAt, i18n.language)}</p>
                <p className="text-xs text-slate-500">{r.createdByName}</p>
              </>
            ),
          },
        ]}
      />
      <ReceiptDetail code={openCode} onClose={() => update({ code: null })} />
    </>
  );
}

function ReceiptDetail({ code, onClose }: { code: string | null; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'inventory', 'receipt', code],
    queryFn: () => inventoryService.receipt(code!),
    enabled: code != null,
  });

  return (
    <Modal
      open={code != null}
      title={t('admin.inventory.receipt.detail', { code })}
      onCancel={onClose}
      footer={null}
      width={720}
      destroyOnHidden
    >
      {isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <Skeleton active />
      ) : (
        <>
          <dl className="mb-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline text-slate-500">{t('admin.inventory.receipt.supplier')}: </dt>
              <dd className="inline">{data.supplier ?? '—'}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500">{t('admin.inventory.receipt.createdAt')}: </dt>
              <dd className="inline">
                {formatDateTime(data.createdAt, i18n.language)} · {data.createdByName}
              </dd>
            </div>
            {data.note && (
              <div className="sm:col-span-2">
                <dt className="inline text-slate-500">{t('admin.inventory.receipt.note')}: </dt>
                <dd className="inline whitespace-pre-line">{data.note}</dd>
              </div>
            )}
          </dl>
          <Table
            size="small"
            pagination={false}
            // Dòng phiếu nhập không có id riêng: dùng thứ tự dòng làm khoá
            dataSource={data.items.map((item, i) => ({ ...item, key: i }))}
            columns={[
              {
                title: t('admin.inventory.product'),
                key: 'name',
                render: (_, item) => unitName(item),
              },
              { title: t('admin.inventory.receipt.quantity'), dataIndex: 'quantity', width: 90 },
              {
                title: t('admin.inventory.receipt.unitCost'),
                dataIndex: 'unitCost',
                width: 130,
                render: (v: number) => formatPrice(v),
              },
              {
                title: t('admin.inventory.receipt.lineTotal'),
                dataIndex: 'lineTotal',
                width: 140,
                render: (v: number) => formatPrice(v),
              },
            ]}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} className="font-semibold">
                  {t('admin.inventory.receipt.total')}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} className="font-semibold">
                  {data.totalQuantity}
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} />
                <Table.Summary.Cell index={3} className="font-semibold">
                  {formatPrice(data.totalCost)}
                </Table.Summary.Cell>
              </Table.Summary.Row>
            )}
          />
        </>
      )}
    </Modal>
  );
}

type ReceiptLine = { unit?: string; quantity?: number; unitCost?: number };
type ReceiptFormValues = { supplier?: string; note?: string; items: ReceiptLine[] };

function ReceiptDrawer({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (code: string) => void;
}) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm<ReceiptFormValues>();
  const lines = Form.useWatch('items', form) ?? [];
  const total = lines.reduce((sum, l) => sum + (l?.quantity ?? 0) * (l?.unitCost ?? 0), 0);
  const totalQuantity = lines.reduce((sum, l) => sum + (l?.quantity ?? 0), 0);

  const create = useMutation({
    mutationFn: (values: ReceiptFormValues) =>
      inventoryService.createReceipt({
        supplier: values.supplier?.trim() || undefined,
        note: values.note?.trim() || undefined,
        items: values.items.map((l) => {
          const [productId, variantId] = l.unit!.split(':');
          return { productId, variantId: variantId || null, quantity: l.quantity!, unitCost: l.unitCost! };
        }),
      }),
    onSuccess: (receipt) => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void message.success(t('admin.inventory.receipt.created', { code: receipt.code }));
      form.resetFields();
      onClose();
      onCreated(receipt.code);
    },
    onError: (err) => void message.error(getErrorMessage(err, t)),
  });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={t('admin.inventory.receipt.create')}
      size={760}
      destroyOnHidden
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {t('admin.inventory.receipt.totalQuantity')}: <b>{totalQuantity}</b> · {t('admin.inventory.receipt.total')}:{' '}
            <b className="text-slate-900">{formatPrice(total)}</b>
          </p>
          <div className="flex gap-2">
            <Button onClick={onClose}>{t('common.actions.cancel')}</Button>
            <Button type="primary" loading={create.isPending} onClick={() => form.submit()}>
              {t('admin.inventory.receipt.submit')}
            </Button>
          </div>
        </div>
      }
    >
      <Form<ReceiptFormValues>
        form={form}
        layout="vertical"
        initialValues={{ items: [{}] }}
        onFinish={(values) => create.mutate(values)}
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item name="supplier" label={t('admin.inventory.receipt.supplier')} rules={[{ max: 150 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="note" label={t('admin.inventory.receipt.note')} rules={[{ max: 500 }]}>
            <Input />
          </Form.Item>
        </div>
        <p className="mb-2 font-medium text-slate-900">{t('admin.inventory.receipt.items')}</p>
        <p className="mb-3 text-xs text-slate-500">{t('admin.inventory.receipt.costHint')}</p>
        <Form.List
          name="items"
          rules={[
            {
              validator: async (_, items?: ReceiptLine[]) => {
                if (!items?.length) throw new Error(t('admin.inventory.receipt.noLines'));
                const keys = items.map((l) => l?.unit).filter(Boolean);
                if (new Set(keys).size !== keys.length) throw new Error(t('admin.inventory.receipt.duplicate'));
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <>
              {fields.map((field, index) => (
                <div key={field.key} className="mb-2 grid grid-cols-[1fr_90px_140px_32px] items-start gap-2">
                  <Form.Item
                    name={[field.name, 'unit']}
                    className="mb-0"
                    rules={[{ required: true, message: t('admin.inventory.receipt.unitRequired') }]}
                  >
                    <UnitPicker
                      ariaLabel={`${t('admin.inventory.receipt.pickUnit')} ${index + 1}`}
                      onPicked={(u) => {
                        if (form.getFieldValue(['items', field.name, 'unitCost']) == null && u.costPrice != null) {
                          form.setFieldValue(['items', field.name, 'unitCost'], u.costPrice);
                        }
                      }}
                    />
                  </Form.Item>
                  <Form.Item
                    name={[field.name, 'quantity']}
                    className="mb-0"
                    rules={[{ required: true, message: t('admin.inventory.receipt.quantityRequired') }]}
                  >
                    <InputNumber
                      min={1}
                      max={1_000_000}
                      className="w-full"
                      placeholder={t('admin.inventory.receipt.quantity')}
                      aria-label={`${t('admin.inventory.receipt.quantity')} ${index + 1}`}
                    />
                  </Form.Item>
                  <Form.Item
                    name={[field.name, 'unitCost']}
                    className="mb-0"
                    rules={[{ required: true, message: t('admin.inventory.receipt.costRequired') }]}
                  >
                    <MoneyInput
                      placeholder={t('admin.inventory.receipt.unitCost')}
                      aria-label={`${t('admin.inventory.receipt.unitCost')} ${index + 1}`}
                    />
                  </Form.Item>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    disabled={fields.length === 1}
                    onClick={() => remove(field.name)}
                    aria-label={`${t('admin.inventory.receipt.removeLine')} ${index + 1}`}
                  />
                </div>
              ))}
              <Form.ErrorList errors={errors} />
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({})} className="mt-2">
                {t('admin.inventory.receipt.addLine')}
              </Button>
            </>
          )}
        </Form.List>
      </Form>
    </Drawer>
  );
}

/** Chọn sản phẩm / phân loại: tìm trên server (gõ không dấu được), hiện tồn kho hiện tại */
function UnitPicker({
  value,
  onChange,
  onPicked,
  ariaLabel,
}: {
  value?: string;
  onChange?: (value: string) => void;
  onPicked: (unit: StockUnit) => void;
  ariaLabel: string;
}) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [known, setKnown] = useState<Record<string, StockUnit>>({});
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
  const { data, isFetching } = useQuery({
    queryKey: ['admin', 'inventory', 'units', { keyword, picker: true }],
    queryFn: () => inventoryService.units({ keyword: keyword || undefined, size: 20 }),
    placeholderData: keepPreviousData,
  });
  const units = data?.items ?? [];
  const selected = value ? known[value] : undefined;
  const options = [...units, ...(selected && !units.some((u) => unitKey(u) === value) ? [selected] : [])];

  return (
    <Select
      showSearch={{ filterOption: false, onSearch: setInput }}
      value={value}
      loading={isFetching}
      placeholder={t('admin.inventory.receipt.pickUnit')}
      aria-label={ariaLabel}
      notFoundContent={isFetching ? null : undefined}
      onChange={(key: string) => {
        const unit = options.find((u) => unitKey(u) === key);
        if (unit) {
          setKnown((prev) => ({ ...prev, [key]: unit }));
          onPicked(unit);
        }
        onChange?.(key);
      }}
      options={options.map((u) => ({
        value: unitKey(u),
        label: (
          <span className="flex justify-between gap-2">
            <span className="truncate">{unitName(u)}</span>
            <span className="shrink-0 text-xs text-slate-400">
              {t('admin.inventory.stockShort', { count: u.stock })}
            </span>
          </span>
        ),
        title: unitName(u),
      }))}
    />
  );
}

// ------------------------------------------------------------------ Lịch sử kho

function MovementsTab() {
  const { t, i18n } = useTranslation();
  const [params, update] = useParamsUpdater();
  const productId = params.get('productId') ?? undefined;
  const productName = params.get('pname');
  const typeParam = params.get('type');
  const type = MOVEMENT_TYPES.find((x) => x === typeParam);
  const reference = params.get('ref') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);

  const search = { productId, type, reference, page, size: PAGE_SIZE };
  const { data, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'inventory', 'movements', search],
    queryFn: () => inventoryService.movements(search),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Select<StockMovementType>
          allowClear
          value={type}
          placeholder={t('admin.inventory.movement.allTypes')}
          onChange={(value) => update({ type: value ?? null, page: null })}
          options={MOVEMENT_TYPES.map((value) => ({ value, label: t(`admin.inventory.movement.types.${value}`) }))}
          className="w-48"
          aria-label={t('admin.inventory.movement.type')}
        />
        <Input.Search
          allowClear
          defaultValue={reference}
          placeholder={t('admin.inventory.movement.searchReference')}
          onSearch={(value) => update({ ref: value.trim() || null, page: null })}
          className="max-w-xs"
        />
        {productId && (
          <Tag closable onClose={() => update({ productId: null, pname: null, page: null })} className="py-1">
            {t('admin.inventory.movement.productFilter', { name: productName ?? `#${productId}` })}
          </Tag>
        )}
      </div>
      <Table<StockMovement>
        rowKey="id"
        loading={isFetching}
        dataSource={data?.items}
        scroll={{ x: 1000 }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (next) => update({ page: next > 1 ? String(next) : null }),
        }}
        columns={[
          {
            title: t('admin.inventory.movement.time'),
            dataIndex: 'createdAt',
            width: 160,
            render: (v: string) => formatDateTime(v, i18n.language),
          },
          {
            title: t('admin.inventory.product'),
            key: 'product',
            render: (_, m) => (
              <>
                <p className="line-clamp-1 font-medium">{m.productName}</p>
                {m.variantName && <p className="text-xs text-slate-500">{m.variantName}</p>}
              </>
            ),
          },
          {
            title: t('admin.inventory.movement.type'),
            dataIndex: 'type',
            width: 140,
            render: (v: StockMovementType) => (
              <Tag color={TYPE_COLOR[v]} className="m-0">
                {t(`admin.inventory.movement.types.${v}`)}
              </Tag>
            ),
          },
          {
            title: t('admin.inventory.movement.change'),
            dataIndex: 'quantity',
            width: 100,
            align: 'right',
            render: (q: number) => (
              <span className={q > 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-red-500'}>
                {q > 0 ? `+${q}` : q}
              </span>
            ),
          },
          { title: t('admin.inventory.movement.stockAfter'), dataIndex: 'stockAfter', width: 100, align: 'right' },
          {
            title: t('admin.inventory.movement.reference'),
            key: 'reference',
            width: 170,
            render: (_, m) => <ReferenceLink movement={m} />,
          },
          {
            title: t('admin.inventory.movement.actor'),
            key: 'actor',
            render: (_, m) => (
              <>
                <p>{m.actorName ?? <span className="text-slate-400">{t('admin.inventory.movement.system')}</span>}</p>
                {m.note && <p className="text-xs text-slate-500">{m.note}</p>}
              </>
            ),
          },
        ]}
      />
    </>
  );
}

function ReferenceLink({ movement: m }: { movement: StockMovement }) {
  if (!m.reference) return <span className="text-slate-400">—</span>;
  const code = encodeURIComponent(m.reference);
  const to =
    m.type === 'SALE' || m.type === 'CANCEL'
      ? `${ROUTES.adminOrders}?code=${code}`
      : m.type === 'RETURN' || m.type === 'EXCHANGE'
        ? `${ROUTES.adminReturns}?code=${code}`
        : m.type === 'RECEIPT'
          ? `${ROUTES.adminInventory}?tab=receipts&code=${code}`
          : null;
  return to ? (
    <Link to={to} className="font-medium text-brand-600">
      {m.reference}
    </Link>
  ) : (
    <span>{m.reference}</span>
  );
}
