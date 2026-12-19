import { DeleteOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button, Input, InputNumber, Select, Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { thousandsInput } from '../../lib/antd-form';
import { mediaUrl } from '../../lib/api';
import { EMPTY_VARIANT_CONFIG, type VariantConfig } from '../../lib/variants';
import type { AdminVariantPayload } from '../../types';

const MAX_OPTIONS = 2;
const keyOf = (options: string[]) => options.map((o) => o.trim().toLowerCase()).join('\u0000');

const money = {
  min: 0,
  step: 1000,
  ...thousandsInput,
};

type Props = {
  value?: VariantConfig;
  onChange?: (value: VariantConfig) => void;
  /** Ảnh của sản phẩm — chọn làm ảnh riêng cho biến thể */
  images?: string[];
  /** Giá / tồn kho mặc định cho biến thể mới tạo */
  defaultPrice?: number | null;
};

/**
 * Biến thể sản phẩm: nhập tên + giá trị thuộc tính, bấm "Tạo biến thể" để sinh mọi tổ hợp
 * (giữ nguyên giá / tồn kho của tổ hợp đã có), rồi chỉnh giá, tồn kho, ảnh từng dòng.
 */
export function ProductVariantsField({ value = EMPTY_VARIANT_CONFIG, onChange, images = [], defaultPrice }: Props) {
  const { t } = useTranslation();
  const set = (patch: Partial<VariantConfig>) => onChange?.({ ...value, ...patch });

  const setOption = (index: number, name: string, values: string[]) => {
    const optionNames = [...value.optionNames];
    const optionValues = [...value.optionValues];
    optionNames[index] = name;
    optionValues[index] = [...new Set(values.map((v) => v.trim()).filter(Boolean))];
    set({ optionNames, optionValues });
  };

  const removeOption = (index: number) => {
    set({
      optionNames: value.optionNames.filter((_, i) => i !== index),
      optionValues: value.optionValues.filter((_, i) => i !== index),
      variants: [],
    });
  };

  /** Sinh mọi tổ hợp giá trị; tổ hợp đã có giữ nguyên dữ liệu (và id => không mất lịch sử đơn) */
  const generate = () => {
    const lists = value.optionValues.filter((_, i) => value.optionNames[i]?.trim());
    if (lists.length === 0 || lists.some((list) => list.length === 0)) return;
    const combos = lists.reduce<string[][]>(
      (acc, list) => acc.flatMap((prefix) => list.map((v) => [...prefix, v])),
      [[]],
    );
    const existing = new Map(value.variants.map((v) => [keyOf(v.options), v]));
    set({
      variants: combos.map(
        (options) =>
          existing.get(keyOf(options)) ?? { options, price: defaultPrice ?? 0, originalPrice: null, stock: 0 },
      ),
    });
  };

  const updateRow = (index: number, patch: Partial<AdminVariantPayload>) =>
    set({ variants: value.variants.map((row, i) => (i === index ? { ...row, ...patch } : row)) });

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-3">
      {value.optionNames.map((name, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
          <Input
            value={name}
            maxLength={30}
            placeholder={t('admin.products.variants.optionName', { n: index + 1 })}
            aria-label={t('admin.products.variants.optionName', { n: index + 1 })}
            onChange={(e) => setOption(index, e.target.value, value.optionValues[index] ?? [])}
          />
          <Select
            mode="tags"
            value={value.optionValues[index] ?? []}
            tokenSeparators={[',']}
            open={false}
            suffixIcon={null}
            placeholder={t('admin.products.variants.optionValues')}
            aria-label={t('admin.products.variants.optionValues')}
            onChange={(values: string[]) => setOption(index, name, values)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            disabled={value.optionNames.length === 1}
            onClick={() => removeOption(index)}
            aria-label={t('common.actions.delete')}
          />
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        {value.optionNames.length < MAX_OPTIONS && (
          <Button
            onClick={() => set({ optionNames: [...value.optionNames, ''], optionValues: [...value.optionValues, []] })}
          >
            {t('admin.products.variants.addOption')}
          </Button>
        )}
        <Button type="primary" ghost icon={<ThunderboltOutlined />} onClick={generate}>
          {t('admin.products.variants.generate')}
        </Button>
      </div>

      {value.variants.length > 0 && (
        <Table<AdminVariantPayload>
          size="small"
          rowKey={(row) => keyOf(row.options)}
          dataSource={value.variants}
          pagination={false}
          scroll={{ x: 640 }}
          columns={[
            {
              title: t('admin.products.variants.name'),
              key: 'name',
              render: (_, row) => <span className="font-medium">{row.options.join(' / ')}</span>,
            },
            {
              title: t('admin.products.price'),
              key: 'price',
              width: 140,
              render: (_, row, index) => (
                <InputNumber<number>
                  {...money}
                  size="small"
                  className="w-full"
                  value={row.price}
                  status={row.price == null ? 'error' : undefined}
                  onChange={(v) => updateRow(index, { price: v ?? 0 })}
                  aria-label={`${t('admin.products.price')} ${row.options.join(' / ')}`}
                />
              ),
            },
            {
              title: t('admin.products.originalPrice'),
              key: 'originalPrice',
              width: 140,
              render: (_, row, index) => (
                <InputNumber<number>
                  {...money}
                  size="small"
                  className="w-full"
                  value={row.originalPrice ?? undefined}
                  onChange={(v) => updateRow(index, { originalPrice: v || null })}
                  aria-label={`${t('admin.products.originalPrice')} ${row.options.join(' / ')}`}
                />
              ),
            },
            {
              title: t('admin.products.stock'),
              key: 'stock',
              width: 100,
              render: (_, row, index) => (
                <InputNumber
                  min={0}
                  max={1_000_000}
                  size="small"
                  className="w-full"
                  value={row.stock}
                  // Phân loại đã lưu: tồn kho chỉ đổi qua phiếu nhập / kiểm kê ở trang Kho hàng
                  disabled={row.id != null}
                  title={row.id != null ? t('admin.products.stockManaged') : undefined}
                  onChange={(v) => updateRow(index, { stock: v ?? 0 })}
                  aria-label={`${t('admin.products.stock')} ${row.options.join(' / ')}`}
                />
              ),
            },
            {
              title: t('admin.products.variants.image'),
              key: 'image',
              width: 110,
              render: (_, row, index) => (
                <Select
                  size="small"
                  allowClear
                  className="w-full"
                  value={row.imageUrl ?? undefined}
                  disabled={images.length === 0}
                  onChange={(url?: string) => updateRow(index, { imageUrl: url ?? null })}
                  aria-label={`${t('admin.products.variants.image')} ${row.options.join(' / ')}`}
                  options={images.map((url, i) => ({
                    value: url,
                    label: (
                      <span className="flex items-center gap-1">
                        <img src={mediaUrl(url)} alt="" className="h-5 w-5 rounded object-cover" /> {i + 1}
                      </span>
                    ),
                  }))}
                />
              ),
            },
            {
              key: 'remove',
              width: 40,
              render: (_, row, index) => (
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => set({ variants: value.variants.filter((_, i) => i !== index) })}
                  aria-label={`${t('common.actions.delete')} ${row.options.join(' / ')}`}
                />
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
