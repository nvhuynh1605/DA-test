import { useState } from 'react';
import { DeleteOutlined, EditOutlined, FileExcelOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Switch, Table, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MoneyInput } from '../../components/admin/MoneyInput';
import { ProductImagesField } from '../../components/admin/ProductImagesField';
import { ProductImportDrawer } from '../../components/admin/ProductImportDrawer';
import { ProductVariantsField } from '../../components/admin/ProductVariantsField';
import { ProductImage } from '../../components/ui/ProductImage';
import { applyAntdFieldErrors } from '../../lib/antd-form';
import { getErrorMessage } from '../../lib/errors';
import { formatPrice } from '../../lib/format';
import { EMPTY_VARIANT_CONFIG, variantConfigFrom, type VariantConfig } from '../../lib/variants';
import { ROUTES } from '../../routes';
import { adminService } from '../../services/admin';
import type { AdminProduct, AdminProductPayload } from '../../types';

const PAGE_SIZE = 20;
const FORM_FIELDS = [
  'name',
  'slug',
  'description',
  'categoryId',
  'price',
  'originalPrice',
  'stock',
  'lowStockThreshold',
  'images',
  'placeholder',
];

/** Giá trị form: payload gửi lên + ô bật biến thể + cấu hình biến thể (tách ra lúc lưu) */
type ProductFormValues = AdminProductPayload & { hasVariants: boolean; variantConfig: VariantConfig };

type Filters = { q?: string; categoryId?: string; active?: boolean; page: number };

export function AdminProductsPage() {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<Filters>({ page: 1 });
  /** null: đóng form; 'new': thêm mới; object: đang sửa */
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const params = { ...filters, size: PAGE_SIZE };
  const productsQuery = useQuery({
    queryKey: ['admin', 'products', params],
    queryFn: () => adminService.products(params),
    placeholderData: keepPreviousData,
  });
  const categoriesQuery = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminService.categories });
  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: c.id,
    label: `${c.icon ?? ''} ${c.name}`,
  }));

  /** Sau khi thêm/sửa/xoá: làm mới cả dữ liệu quản trị lẫn trang cửa hàng */
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
    void queryClient.invalidateQueries({ queryKey: ['products'] });
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const remove = useMutation({
    mutationFn: adminService.deleteProduct,
    onSuccess: () => {
      invalidate();
      void message.success(t('admin.products.deleted'));
    },
    onError: (error) => void message.error(getErrorMessage(error, t)),
  });

  const data = productsQuery.data;

  /** Xuất theo bộ lọc đang chọn (định dạng nhập lại được) */
  const exportExcel = async () => {
    setExporting(true);
    try {
      await adminService.exportProducts({ q: filters.q, categoryId: filters.categoryId, active: filters.active });
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.products')}</h1>
        <div className="flex flex-wrap gap-2">
          <Button icon={<FileExcelOutlined />} loading={exporting} onClick={() => void exportExcel()}>
            {t('admin.products.import.export')}
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImporting(true)}>
            {t('admin.products.import.open')}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>
            {t('admin.products.add')}
          </Button>
        </div>
      </div>

      <ProductImportDrawer open={importing} onClose={() => setImporting(false)} onImported={invalidate} />

      <div className="flex flex-wrap gap-3">
        <Input.Search
          allowClear
          placeholder={t('admin.products.searchPlaceholder')}
          onSearch={(q) => setFilters((f) => ({ ...f, q: q.trim() || undefined, page: 1 }))}
          className="max-w-xs"
        />
        <Select
          allowClear
          placeholder={t('admin.products.category')}
          options={categoryOptions}
          onChange={(categoryId?: string) => setFilters((f) => ({ ...f, categoryId, page: 1 }))}
          className="min-w-44"
        />
        <Select
          value={filters.active === undefined ? 'all' : String(filters.active)}
          onChange={(v) => setFilters((f) => ({ ...f, active: v === 'all' ? undefined : v === 'true', page: 1 }))}
          options={[
            { value: 'all', label: t('admin.all') },
            { value: 'true', label: t('admin.products.active') },
            { value: 'false', label: t('admin.products.inactive') },
          ]}
          className="min-w-36"
        />
      </div>

      <Table<AdminProduct>
        rowKey="id"
        loading={productsQuery.isFetching}
        dataSource={data?.items}
        scroll={{ x: 900 }}
        pagination={{
          current: filters.page,
          pageSize: PAGE_SIZE,
          total: data?.totalItems,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
        columns={[
          {
            title: t('admin.products.name'),
            key: 'name',
            render: (_, p) => (
              <div className="flex items-center gap-3">
                <ProductImage
                  name={p.name}
                  imageUrl={p.imageUrl}
                  placeholder={p.placeholder}
                  className="h-12 w-12"
                  emojiClassName="text-2xl"
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium">{p.name}</p>
                  <p className="text-xs text-slate-400">{p.slug}</p>
                </div>
              </div>
            ),
          },
          { title: t('admin.products.category'), dataIndex: 'categoryName', width: 140 },
          {
            title: t('admin.products.price'),
            dataIndex: 'price',
            align: 'right',
            width: 130,
            render: (price: number, p) => (
              <>
                <p className="font-medium">
                  {p.variants.length > 0 ? t('product.priceFrom', { value: formatPrice(price) }) : formatPrice(price)}
                </p>
                {p.variants.length > 0 && (
                  <p className="text-xs text-slate-500">
                    {t('admin.products.variants.count', { count: p.variants.length })}
                  </p>
                )}
                {p.originalPrice && (
                  <p className="text-xs text-slate-400 line-through">{formatPrice(p.originalPrice)}</p>
                )}
              </>
            ),
          },
          {
            title: t('admin.products.stock'),
            dataIndex: 'stock',
            align: 'right',
            width: 90,
            // Ngưỡng mặc định của hệ thống là 10 (LOW_STOCK_THRESHOLD); trang Kho hàng tính chính xác theo phân loại
            render: (stock: number, p) => (
              <span className={stock <= (p.lowStockThreshold ?? 10) ? 'font-semibold text-red-500' : undefined}>
                {stock}
              </span>
            ),
          },
          {
            title: t('admin.products.sold'),
            dataIndex: 'soldCount',
            align: 'right',
            width: 90,
            render: (v: number) => v.toLocaleString(i18n.language),
          },
          {
            title: t('admin.products.status'),
            key: 'status',
            width: 150,
            render: (_, p) => (
              <div className="flex flex-wrap gap-1">
                <Tag color={p.active ? 'green' : 'default'}>
                  {p.active ? t('admin.products.active') : t('admin.products.inactive')}
                </Tag>
                {p.featured && <Tag color="blue">{t('admin.products.featured')}</Tag>}
                {p.isNew && <Tag color="cyan">{t('admin.products.new')}</Tag>}
              </div>
            ),
          },
          {
            title: t('admin.actions'),
            key: 'actions',
            width: 110,
            fixed: 'right',
            render: (_, p) => (
              <div className="flex gap-1">
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  onClick={() => setEditing(p)}
                  aria-label={`${t('common.actions.edit')} ${p.name}`}
                />
                <Popconfirm
                  title={t('admin.products.deleteConfirm')}
                  onConfirm={() => remove.mutateAsync(p.id).catch(() => undefined)}
                  okButtonProps={{ danger: true }}
                  okText={t('common.actions.delete')}
                  cancelText={t('common.actions.cancel')}
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`${t('common.actions.delete')} ${p.name}`}
                  />
                </Popconfirm>
              </div>
            ),
          },
        ]}
      />

      {editing && (
        <ProductFormModal
          product={editing === 'new' ? null : editing}
          categoryOptions={categoryOptions}
          onClose={() => setEditing(null)}
          onSaved={() => {
            invalidate();
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

type ProductFormModalProps = {
  product: AdminProduct | null;
  categoryOptions: { value: string; label: string }[];
  onClose: () => void;
  onSaved: () => void;
};

function ProductFormModal({ product, categoryOptions, onClose, onSaved }: ProductFormModalProps) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [form] = Form.useForm<ProductFormValues>();
  const hasVariants = Form.useWatch('hasVariants', form) ?? false;
  const images = Form.useWatch('images', form);
  const basePrice = Form.useWatch('price', form);

  const save = useMutation({
    mutationFn: (values: AdminProductPayload) =>
      product ? adminService.updateProduct(product.id, values) : adminService.createProduct(values),
  });

  const onFinish = async ({ hasVariants: withVariants, variantConfig, ...values }: ProductFormValues) => {
    // Chỉ giữ các thuộc tính đã đặt tên; giá / tồn kho của sản phẩm do backend tính từ biến thể
    const named = variantConfig.optionNames.map((name) => name.trim()).filter(Boolean);
    const payload: AdminProductPayload = withVariants
      ? {
          ...values,
          price: null,
          originalPrice: null,
          stock: null,
          optionNames: named,
          variants: variantConfig.variants.map((v) => ({
            id: v.id,
            options: v.options.slice(0, named.length),
            price: v.price,
            originalPrice: v.originalPrice || null,
            stock: v.stock,
            imageUrl: v.imageUrl ?? null,
          })),
        }
      : { ...values, originalPrice: values.originalPrice ?? null, optionNames: [], variants: [] };
    payload.lowStockThreshold = values.lowStockThreshold ?? null;
    try {
      // Ô để trống => không gửi (backend tự tạo slug, coi như không giảm giá...)
      await save.mutateAsync(payload);
      void message.success(t('admin.products.saved'));
      onSaved();
    } catch (error) {
      if (!applyAntdFieldErrors(form, error, FORM_FIELDS)) void message.error(getErrorMessage(error, t));
    }
  };

  const initialValues: Partial<ProductFormValues> = product
    ? {
        name: product.name,
        slug: product.slug,
        description: product.description ?? undefined,
        categoryId: product.categoryId,
        price: product.price,
        originalPrice: product.originalPrice ?? undefined,
        stock: product.stock,
        images: product.images ?? (product.imageUrl ? [product.imageUrl] : []),
        placeholder: product.placeholder ?? undefined,
        isNew: product.isNew,
        featured: product.featured,
        active: product.active,
        lowStockThreshold: product.lowStockThreshold ?? undefined,
        hasVariants: product.variants.length > 0,
        variantConfig: variantConfigFrom(
          product.optionNames,
          product.variants.map((v) => ({ ...v, originalPrice: v.originalPrice ?? null })),
        ),
      }
    : {
        stock: 0,
        images: [],
        isNew: true,
        featured: false,
        active: true,
        hasVariants: false,
        variantConfig: EMPTY_VARIANT_CONFIG,
      };

  const moneyInput = <MoneyInput />;
  // Sản phẩm đã lưu, không phân loại: tồn kho chỉ đổi qua phiếu nhập / kiểm kê
  const stockLocked = product != null && product.variants.length === 0;

  return (
    <Modal
      open
      title={product ? t('admin.products.edit') : t('admin.products.add')}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText={t('common.actions.save')}
      cancelText={t('common.actions.cancel')}
      confirmLoading={save.isPending}
      width={hasVariants ? 900 : 720}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues}
        onFinish={onFinish}
        requiredMark="optional"
        className="mt-4"
      >
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Form.Item
            name="name"
            label={t('admin.products.name')}
            rules={[{ required: true, whitespace: true, max: 200 }]}
            className="sm:col-span-2"
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="slug"
            label={t('admin.products.slug')}
            extra={t('admin.products.slugHint')}
            rules={[{ pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: t('admin.products.slugHint') }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="categoryId" label={t('admin.products.category')} rules={[{ required: true }]}>
            <Select options={categoryOptions} showSearch={{ optionFilterProp: 'label' }} />
          </Form.Item>
          <Form.Item name="hasVariants" valuePropName="checked" className="sm:col-span-2">
            <SwitchRow label={t('admin.products.variants.toggle')} />
          </Form.Item>
          {hasVariants ? (
            <Form.Item
              name="variantConfig"
              required
              label={t('admin.products.variants.label')}
              extra={t('admin.products.variants.hint')}
              className="sm:col-span-2"
              rules={[
                {
                  validator: (_, config?: VariantConfig) => {
                    const named = config?.optionNames.filter((n) => n.trim()) ?? [];
                    if (named.length === 0) return Promise.reject(new Error(t('admin.products.variants.nameRequired')));
                    if (!config?.variants.length)
                      return Promise.reject(new Error(t('admin.products.variants.required')));
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <ProductVariantsField images={images} defaultPrice={basePrice} />
            </Form.Item>
          ) : (
            <>
              <Form.Item name="price" label={t('admin.products.price')} rules={[{ required: true }]}>
                {moneyInput}
              </Form.Item>
              <Form.Item
                name="originalPrice"
                label={t('admin.products.originalPrice')}
                extra={t('admin.products.originalPriceHint')}
              >
                {moneyInput}
              </Form.Item>
              <Form.Item
                name="stock"
                label={t('admin.products.stock')}
                rules={[{ required: true }]}
                extra={stockLocked && <InventoryHint />}
              >
                <InputNumber min={0} max={1_000_000} className="w-full" disabled={stockLocked} />
              </Form.Item>
            </>
          )}
          <Form.Item
            name="lowStockThreshold"
            label={t('admin.products.lowStockThreshold')}
            extra={t('admin.products.lowStockThresholdHint')}
          >
            <InputNumber min={0} max={100_000} className="w-full" />
          </Form.Item>
          <Form.Item
            name="placeholder"
            label={t('admin.products.placeholder')}
            extra={t('admin.products.placeholderHint')}
            rules={[{ max: 20 }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="images" label={t('admin.products.images.label')} className="sm:col-span-2">
            <ProductImagesField />
          </Form.Item>
          <Form.Item
            name="description"
            label={t('admin.products.description')}
            rules={[{ max: 5000 }]}
            className="sm:col-span-2"
          >
            <Input.TextArea rows={4} showCount maxLength={5000} />
          </Form.Item>
        </div>
        <div className="flex flex-col gap-2">
          <Form.Item name="active" valuePropName="checked" noStyle>
            <SwitchRow label={t('admin.products.activeLabel')} />
          </Form.Item>
          <Form.Item name="featured" valuePropName="checked" noStyle>
            <SwitchRow label={t('admin.products.featuredLabel')} />
          </Form.Item>
          <Form.Item name="isNew" valuePropName="checked" noStyle>
            <SwitchRow label={t('admin.products.isNew')} />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
}

/** Công tắc kèm nhãn; nhận checked/onChange từ Form.Item */
function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <Switch checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

function InventoryHint() {
  const { t } = useTranslation();
  return (
    <>
      {t('admin.products.stockManaged')} <Link to={ROUTES.adminInventory}>{t('admin.menu.inventory')}</Link>
    </>
  );
}
