import { useEffect, useState, type ReactNode } from 'react';
import { StarFilled } from '@ant-design/icons';
import { Button, Checkbox, Radio, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { formatPrice } from '../../lib/format';
import { optionKey, type ProductFilters } from '../../lib/product-filters';
import type { ProductFacets } from '../../types';
import { MoneyInput } from '../admin/MoneyInput';

/** Khoảng giá chọn nhanh (VND) */
const PRICE_PRESETS: { min?: number; max?: number }[] = [
  { max: 200_000 },
  { min: 200_000, max: 500_000 },
  { min: 500_000, max: 1_000_000 },
  { min: 1_000_000, max: 5_000_000 },
  { min: 5_000_000 },
];

type Props = {
  filters: ProductFilters;
  facets?: ProductFacets;
  /** Nhận hàm cập nhật (cộng dồn đúng khi bấm nhanh nhiều lựa chọn) */
  onChange: (update: (current: ProductFilters) => ProductFilters) => void;
};

/** Các nhóm lọc + số sản phẩm của từng lựa chọn (facets) */
export function ProductFilterPanel({ filters, facets, onChange }: Props) {
  const { t, i18n } = useTranslation();
  const set = (patch: (current: ProductFilters) => Partial<ProductFilters>) =>
    onChange((current) => ({ ...current, ...patch(current) }));
  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  const short = (n: number) => shortPrice(n, i18n.language);

  if (!facets) return <Skeleton active paragraph={{ rows: 10 }} />;

  return (
    <div className="space-y-6">
      <Section title={t('product.filters.categories')}>
        <div className="flex flex-col gap-1.5">
          {facets.categories.map((c) => {
            const checked = filters.categories.includes(c.slug);
            return (
              <Checkbox
                key={c.slug}
                checked={checked}
                disabled={!checked && c.count === 0}
                onChange={() => set((f) => ({ categories: toggle(f.categories, c.slug) }))}
              >
                <span aria-hidden className="mr-1.5">
                  {c.icon}
                </span>
                {c.name}
                <Count value={c.count} />
              </Checkbox>
            );
          })}
        </div>
      </Section>

      <Section title={t('product.filters.price')}>
        <PriceRange
          min={filters.minPrice}
          max={filters.maxPrice}
          bounds={facets.price}
          onApply={(minPrice, maxPrice) => set(() => ({ minPrice, maxPrice }))}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_PRESETS.map((p) => {
            const active = filters.minPrice === p.min && filters.maxPrice === p.max;
            const label =
              p.min === undefined
                ? t('product.filters.under', { value: short(p.max!) })
                : p.max === undefined
                  ? t('product.filters.over', { value: short(p.min) })
                  : `${short(p.min)} – ${short(p.max)}`;
            return (
              <Chip
                key={label}
                active={active}
                onClick={() =>
                  active
                    ? set(() => ({ minPrice: undefined, maxPrice: undefined }))
                    : set(() => ({ minPrice: p.min, maxPrice: p.max }))
                }
              >
                {label}
              </Chip>
            );
          })}
        </div>
      </Section>

      <Section title={t('product.filters.rating')}>
        <Radio.Group
          className="flex flex-col gap-1.5"
          value={filters.rating ?? 0}
          onChange={(e) => set(() => ({ rating: Number(e.target.value) || undefined }))}
          options={[
            { value: 0, label: t('product.filters.anyRating') },
            ...facets.ratings.map((r) => ({
              value: r.min,
              disabled: r.count === 0 && filters.rating !== r.min,
              label: (
                <span>
                  {t('product.filters.ratingAtLeast', { count: r.min })}{' '}
                  <StarFilled className="text-amber-400" aria-hidden />
                  <Count value={r.count} />
                </span>
              ),
            })),
          ]}
        />
      </Section>

      <Section title={t('product.filters.status')}>
        <div className="flex flex-col gap-1.5">
          {(
            [
              ['inStock', facets.inStock],
              ['onSale', facets.onSale],
              ['newArrival', facets.newArrival],
            ] as const
          ).map(([key, count]) => (
            <Checkbox
              key={key}
              checked={filters[key]}
              disabled={!filters[key] && count === 0}
              onChange={(e) => set(() => ({ [key]: e.target.checked }))}
            >
              {t(`product.filters.${key}`)}
              <Count value={count} />
            </Checkbox>
          ))}
        </div>
      </Section>

      {facets.options.map((option) => (
        <Section key={option.name} title={option.name}>
          <div className="flex flex-wrap gap-2">
            {option.values.map((v) => {
              const key = optionKey(option.name, v.value);
              const active = filters.options.includes(key);
              return (
                <Chip
                  key={key}
                  active={active}
                  disabled={!active && v.count === 0}
                  onClick={() => set((f) => ({ options: toggle(f.options, key) }))}
                  label={`${option.name}: ${v.value}`}
                >
                  {v.value}
                  <span className={cn('ml-1 text-xs', active ? 'text-white/80' : 'text-slate-400')}>{v.count}</span>
                </Chip>
              );
            })}
          </div>
        </Section>
      ))}
    </div>
  );
}

/** 200000 => "200K", 1500000 => "1,5 triệu" / "1.5M" */
function shortPrice(n: number, language: string) {
  const vi = language.startsWith('vi');
  if (n >= 1_000_000) {
    const value = new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(n / 1_000_000);
    return vi ? `${value} triệu` : `${value}M`;
  }
  return `${new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(n / 1000)}K`;
}

function Count({ value }: { value: number }) {
  return <span className="ml-1 text-xs text-slate-400">({value})</span>;
}

/** Giữ giá đang nhập riêng, chỉ áp dụng khi bấm nút (gõ từng số không gọi API liên tục) */
function PriceRange({
  min,
  max,
  bounds,
  onApply,
}: {
  min?: number;
  max?: number;
  bounds: ProductFacets['price'];
  onApply: (min?: number, max?: number) => void;
}) {
  const { t } = useTranslation();
  const [from, setFrom] = useState<number | null>(min ?? null);
  const [to, setTo] = useState<number | null>(max ?? null);
  useEffect(() => {
    setFrom(min ?? null);
    setTo(max ?? null);
  }, [min, max]);
  const invalid = from !== null && to !== null && from > to;
  const changed = (from ?? undefined) !== min || (to ?? undefined) !== max;

  return (
    <div>
      <div className="flex items-center gap-2">
        <MoneyInput
          value={from}
          onChange={setFrom}
          placeholder={bounds ? formatPrice(bounds.min).replace(/\s?₫$/, '') : t('product.filters.from')}
          aria-label={t('product.filters.from')}
          status={invalid ? 'error' : undefined}
          suffix={null}
        />
        <span className="text-slate-400">–</span>
        <MoneyInput
          value={to}
          onChange={setTo}
          placeholder={bounds ? formatPrice(bounds.max).replace(/\s?₫$/, '') : t('product.filters.to')}
          aria-label={t('product.filters.to')}
          status={invalid ? 'error' : undefined}
          suffix={null}
        />
      </div>
      {invalid && <p className="mt-1 mb-0 text-xs text-red-500">{t('product.filters.priceInvalid')}</p>}
      <Button
        block
        className="mt-2"
        disabled={invalid || !changed}
        onClick={() => onApply(from ?? undefined, to ?? undefined)}
      >
        {t('product.filters.applyPrice')}
      </Button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-semibold tracking-wide text-slate-900 uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Chip({
  active,
  disabled,
  onClick,
  label,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        'cursor-pointer rounded-full border px-3 py-1 text-sm transition disabled:cursor-not-allowed disabled:opacity-40',
        active
          ? 'border-brand-500 bg-brand-500 text-white'
          : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-600',
      )}
    >
      {children}
    </button>
  );
}
