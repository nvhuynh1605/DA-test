import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownOutlined, ArrowUpOutlined, FileExcelOutlined, MinusOutlined } from '@ant-design/icons';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Card, DatePicker, Empty, Segmented, Skeleton, Table, Tag, Tooltip } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { ProfitChart } from '../../components/admin/ProfitChart';
import { LoadError } from '../../components/ui/LoadError';
import { parsePeriod, SERIES_COLORS } from '../../lib/chart';
import { getErrorMessage } from '../../lib/errors';
import { formatDate, formatPrice } from '../../lib/format';
import { ROUTES } from '../../routes';
import { reportService, type ReportRange } from '../../services/reports';
import type {
  ReportChannelRow,
  ReportCustomers,
  ReportInventoryRow,
  ReportProductRow,
  ReportProductSort,
} from '../../types';

type Tab = 'overview' | 'products' | 'customers' | 'inventory';
const TABS: Tab[] = ['overview', 'products', 'customers', 'inventory'];
const SORTS: ReportProductSort[] = ['NET_SALES', 'GROSS_PROFIT', 'QUANTITY'];
const INVENTORY_DAYS = [30, 60, 90] as const;
const DATE = 'YYYY-MM-DD';

function useFormatters() {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN';
  return useMemo(
    () => ({
      count: new Intl.NumberFormat(locale),
      compact: new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }),
      percent: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
      day: new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }),
      dayLong: new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }),
      month: new Intl.DateTimeFormat(locale, { month: '2-digit', year: '2-digit' }),
      monthLong: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    }),
    [locale],
  );
}

/**
 * Báo cáo: lãi gộp, sản phẩm & danh mục, khách hàng & kênh bán, tồn kho.
 * URL: ?tab=&from=&to= (ngày đặt hàng, mặc định 30 ngày gần nhất) · &sort= (sản phẩm) · &days= (tồn kho)
 */
export function AdminReportsPage() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((x) => x === params.get('tab')) ?? 'overview';
  const today = dayjs();
  const fromParam = dayjs(params.get('from') ?? '', DATE, true);
  const toParam = dayjs(params.get('to') ?? '', DATE, true);
  const to = toParam.isValid() ? toParam : today;
  const from = fromParam.isValid() && !fromParam.isAfter(to) ? fromParam : to.subtract(29, 'day');
  const range: ReportRange = { from: from.format(DATE), to: to.format(DATE) };
  const [exporting, setExporting] = useState(false);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };

  const presets: { label: string; value: [Dayjs, Dayjs] }[] = [
    { label: t('admin.reports.presets.last7'), value: [today.subtract(6, 'day'), today] },
    { label: t('admin.reports.presets.last30'), value: [today.subtract(29, 'day'), today] },
    { label: t('admin.reports.presets.last90'), value: [today.subtract(89, 'day'), today] },
    { label: t('admin.reports.presets.thisMonth'), value: [today.startOf('month'), today] },
    {
      label: t('admin.reports.presets.lastMonth'),
      value: [today.subtract(1, 'month').startOf('month'), today.subtract(1, 'month').endOf('month')],
    },
    { label: t('admin.reports.presets.thisYear'), value: [today.startOf('year'), today] },
  ];

  const download = async () => {
    setExporting(true);
    try {
      await reportService.export(range);
    } catch (error) {
      void message.error(getErrorMessage(error, t));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin.menu.reports')}</h1>
        {tab !== 'inventory' && (
          <div className="flex flex-wrap items-center gap-2">
            <DatePicker.RangePicker
              value={[from, to]}
              allowClear={false}
              format="DD/MM/YYYY"
              presets={presets}
              disabledDate={(d) => d.isAfter(today, 'day')}
              onChange={(value) => {
                if (value?.[0] && value[1]) update({ from: value[0].format(DATE), to: value[1].format(DATE) });
              }}
              aria-label={t('admin.reports.range')}
            />
            <Button icon={<FileExcelOutlined />} loading={exporting} onClick={() => void download()}>
              {t('admin.reports.export')}
            </Button>
          </div>
        )}
      </div>
      <Segmented<Tab>
        value={tab}
        onChange={(value) => update({ tab: value === 'overview' ? null : value, sort: null, days: null })}
        options={TABS.map((value) => ({ value, label: t(`admin.reports.tabs.${value}`) }))}
      />
      {tab === 'overview' && <OverviewTab range={range} />}
      {tab === 'products' && <ProductsTab range={range} />}
      {tab === 'customers' && <CustomersTab range={range} />}
      {tab === 'inventory' && <InventoryTab />}
    </div>
  );
}

// ------------------------------------------------------------------ Tổng quan

type Kpi = {
  key: string;
  value: string;
  /** Thay đổi so với kỳ trước: % (giá trị) hoặc điểm % (tỉ lệ); null = không so được */
  delta: { text: string; direction: 'up' | 'down' | 'flat'; good: boolean | null } | null;
  hint?: string;
};

function relativeDelta(current: number, previous: number, percent: Intl.NumberFormat, higherIsBetter = true) {
  if (previous === 0) return null;
  const change = (current - previous) / Math.abs(previous);
  const direction = Math.abs(change) < 0.0005 ? 'flat' : change > 0 ? 'up' : 'down';
  return {
    text: `${change > 0 ? '+' : ''}${percent.format(change)}`,
    direction,
    good: direction === 'flat' ? null : change > 0 === higherIsBetter,
  } as const;
}

function pointDelta(current: number | null, previous: number | null, higherIsBetter = true) {
  if (current == null || previous == null) return null;
  const diff = (current - previous) * 100;
  const direction = Math.abs(diff) < 0.05 ? 'flat' : diff > 0 ? 'up' : 'down';
  return {
    text: `${diff > 0 ? '+' : ''}${diff.toFixed(1)} pp`,
    direction,
    good: direction === 'flat' ? null : diff > 0 === higherIsBetter,
  } as const;
}

function KpiTile({ kpi }: { kpi: Kpi }) {
  const { t } = useTranslation();
  const Icon =
    kpi.delta?.direction === 'up'
      ? ArrowUpOutlined
      : kpi.delta?.direction === 'down'
        ? ArrowDownOutlined
        : MinusOutlined;
  const tone =
    kpi.delta?.good === true ? 'text-emerald-700' : kpi.delta?.good === false ? 'text-red-600' : 'text-slate-500';
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">
        {t(`admin.reports.kpi.${kpi.key}`)}
        {kpi.hint && <span className="text-slate-400"> · {kpi.hint}</span>}
      </p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{kpi.value}</p>
      <p className={`mt-1 flex items-center gap-1 text-xs ${tone}`}>
        {kpi.delta ? (
          <>
            <Icon aria-hidden />
            <span>{kpi.delta.text}</span>
            <span className="text-slate-400">{t('admin.reports.vsPrevious')}</span>
          </>
        ) : (
          <span className="text-slate-400">{t('admin.reports.noPrevious')}</span>
        )}
      </p>
    </div>
  );
}

function OverviewTab({ range }: { range: ReportRange }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'reports', 'overview', range],
    queryFn: () => reportService.overview(range),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;

  const c = data.current;
  const p = data.previous;
  const rate = (v: number | null) => (v == null ? '—' : f.percent.format(v));
  const kpis: Kpi[] = [
    { key: 'netSales', value: formatPrice(c.netSales), delta: relativeDelta(c.netSales, p.netSales, f.percent) },
    {
      key: 'grossProfit',
      value: formatPrice(c.grossProfit),
      delta: relativeDelta(c.grossProfit, p.grossProfit, f.percent),
    },
    { key: 'grossMargin', value: rate(c.grossMargin), delta: pointDelta(c.grossMargin, p.grossMargin) },
    {
      key: 'deliveredOrders',
      value: f.count.format(c.deliveredOrders),
      delta: relativeDelta(c.deliveredOrders, p.deliveredOrders, f.percent),
    },
    {
      key: 'averageOrderValue',
      value: formatPrice(c.averageOrderValue),
      delta: relativeDelta(c.averageOrderValue, p.averageOrderValue, f.percent),
    },
    {
      key: 'customers',
      value: f.count.format(c.customers),
      hint: t('admin.reports.newCount', { count: c.newCustomers }),
      delta: relativeDelta(c.customers, p.customers, f.percent),
    },
    {
      key: 'cancelRate',
      value: rate(c.cancelRate),
      delta:
        c.placedOrders + c.cancelledOrders && p.placedOrders + p.cancelledOrders
          ? pointDelta(c.cancelRate, p.cancelRate, false)
          : null,
    },
    {
      key: 'returnRate',
      value: rate(c.returnRate),
      delta: c.deliveredOrders && p.deliveredOrders ? pointDelta(c.returnRate, p.returnRate, false) : null,
    },
  ];

  const groupBy = data.groupBy;
  const shortLabel = (period: string) => (groupBy === 'MONTH' ? f.month : f.day).format(parsePeriod(period));
  const longLabel = (period: string) => (groupBy === 'MONTH' ? f.monthLong : f.dayLong).format(parsePeriod(period));
  const empty = c.deliveredOrders === 0;

  return (
    <div
      className={`space-y-4 transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`}
      aria-busy={isPlaceholderData}
    >
      <p className="text-sm text-slate-500">
        {t('admin.reports.basis')} ·{' '}
        {t('admin.reports.previousPeriod', {
          from: formatShort(data.previousFrom),
          to: formatShort(data.previousTo),
        })}
      </p>
      {c.costCoverage != null && c.costCoverage < 0.995 && (
        <Alert
          type="info"
          showIcon
          title={t('admin.reports.coverage', { percent: f.percent.format(1 - c.costCoverage) })}
          description={
            <>
              {t('admin.reports.coverageHint')} <Link to={ROUTES.adminInventory}>{t('admin.menu.inventory')}</Link>
            </>
          }
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiTile key={kpi.key} kpi={kpi} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card
          title={t('admin.reports.chartTitle')}
          extra={
            <Segmented
              size="small"
              value={view}
              onChange={setView}
              options={[
                { value: 'chart', label: t('admin.dashboard.chart.viewChart') },
                { value: 'table', label: t('admin.dashboard.chart.viewTable') },
              ]}
            />
          }
        >
          {empty ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('admin.reports.empty')} />
          ) : view === 'chart' ? (
            <ProfitChart
              points={data.series}
              shortLabel={shortLabel}
              longLabel={longLabel}
              formatTick={(v) => f.compact.format(v)}
              formatMoney={formatPrice}
              formatCount={(v) => f.count.format(v)}
              ariaLabel={t('admin.reports.chartAria', {
                from: longLabel(data.series[0]?.period ?? data.from),
                to: longLabel(data.series.at(-1)?.period ?? data.to),
              })}
            />
          ) : (
            <Table
              size="small"
              rowKey="period"
              pagination={false}
              scroll={{ y: 320 }}
              dataSource={[...data.series].reverse()}
              columns={[
                { title: t('admin.dashboard.chart.period'), dataIndex: 'period', render: (v: string) => longLabel(v) },
                { title: t('admin.reports.metrics.orders'), dataIndex: 'orders', align: 'right' },
                {
                  title: t('admin.reports.metrics.netSales'),
                  dataIndex: 'netSales',
                  align: 'right',
                  render: (v: number) => formatPrice(v),
                },
                {
                  title: t('admin.reports.metrics.cogs'),
                  dataIndex: 'cogs',
                  align: 'right',
                  render: (v: number) => formatPrice(v),
                },
                {
                  title: t('admin.reports.metrics.grossProfit'),
                  dataIndex: 'grossProfit',
                  align: 'right',
                  render: (v: number) => formatPrice(v),
                },
              ]}
            />
          )}
        </Card>

        <Card title={t('admin.reports.breakdown.title')}>
          <dl className="space-y-2 text-sm">
            <BreakdownRow label={t('admin.reports.breakdown.grossSales')} value={c.grossSales} />
            <BreakdownRow label={t('admin.reports.breakdown.discounts')} value={-c.discounts} />
            <BreakdownRow label={t('admin.reports.breakdown.refunds')} value={-c.refunds} />
            <BreakdownRow label={t('admin.reports.metrics.netSales')} value={c.netSales} total />
            <BreakdownRow label={t('admin.reports.breakdown.cogs')} value={-c.cogs} />
            {c.costedSales < c.netSales && (
              <BreakdownRow label={t('admin.reports.breakdown.uncosted')} value={-(c.netSales - c.costedSales)} />
            )}
            <BreakdownRow label={t('admin.reports.metrics.grossProfit')} value={c.grossProfit} total />
            <div className="border-t border-dashed border-slate-200 pt-2" />
            <BreakdownRow label={t('admin.reports.breakdown.shipping')} value={c.shippingFees} muted />
            <BreakdownRow label={t('admin.reports.breakdown.revenue')} value={c.revenue} muted />
            <BreakdownRow label={t('admin.reports.breakdown.units')} value={c.units} muted count />
          </dl>
        </Card>
      </div>
    </div>
  );
}

const formatShort = (iso: string) => dayjs(iso).format('DD/MM/YYYY');

function BreakdownRow({
  label,
  value,
  total,
  muted,
  count,
}: {
  label: string;
  value: number;
  total?: boolean;
  muted?: boolean;
  count?: boolean;
}) {
  const f = useFormatters();
  return (
    <div
      className={`flex justify-between gap-4 ${total ? 'border-t border-slate-200 pt-2 font-semibold text-slate-900' : ''}`}
    >
      <dt className={muted ? 'text-slate-500' : 'text-slate-600'}>{label}</dt>
      <dd className={muted ? 'text-slate-500' : undefined}>
        {count ? f.count.format(value) : value < 0 ? `−${formatPrice(-value)}` : formatPrice(value)}
      </dd>
    </div>
  );
}

// ------------------------------------------------------------------ Sản phẩm

/** Thanh tỉ trọng nhỏ (1 màu, dài theo %) + số % */
function ShareBar({ share }: { share: number }) {
  const f = useFormatters();
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, share * 100)}%`, background: SERIES_COLORS[0] }}
        />
      </div>
      <span className="w-12 text-right text-xs text-slate-500">{f.percent.format(share)}</span>
    </div>
  );
}

function ProfitCell({ profit, margin }: { profit: number | null; margin: number | null }) {
  const { t } = useTranslation();
  const f = useFormatters();
  if (profit == null) return <span className="text-slate-400">{t('admin.reports.noCost')}</span>;
  return (
    <span className={profit < 0 ? 'text-red-600' : undefined}>
      {formatPrice(profit)}
      {margin != null && <span className="ml-1 text-xs text-slate-500">({f.percent.format(margin)})</span>}
    </span>
  );
}

function ProductsTab({ range }: { range: ReportRange }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const [params, setParams] = useSearchParams();
  const sort = SORTS.find((x) => x === params.get('sort')) ?? 'NET_SALES';
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'reports', 'products', range, sort],
    queryFn: () => reportService.products({ ...range, sort, limit: 50 }),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;

  return (
    <div className="space-y-4">
      <Card
        title={t('admin.reports.products.title')}
        extra={
          <Segmented<ReportProductSort>
            size="small"
            value={sort}
            onChange={(value) => {
              const next = new URLSearchParams(params);
              if (value === 'NET_SALES') next.delete('sort');
              else next.set('sort', value);
              setParams(next);
            }}
            options={SORTS.map((value) => ({ value, label: t(`admin.reports.products.sort.${value}`) }))}
          />
        }
      >
        <Table<ReportProductRow>
          size="small"
          rowKey={(r) => r.productId ?? r.name}
          loading={isFetching}
          dataSource={data.products}
          pagination={false}
          scroll={{ x: 860 }}
          locale={{ emptyText: t('admin.reports.empty') }}
          columns={[
            { title: '#', key: 'rank', width: 44, render: (_, __, i) => i + 1 },
            {
              title: t('admin.inventory.product'),
              key: 'name',
              render: (_, r) => (
                <span className="flex items-center gap-2">
                  {r.productId ? (
                    <Link to={`/products/${r.slug}`} className="font-medium text-slate-900 hover:text-brand-600">
                      {r.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{r.name}</span>
                  )}
                  {!r.fullyCosted && r.grossProfit != null && (
                    <Tooltip title={t('admin.reports.partialCostHint')}>
                      <Tag className="m-0">{t('admin.reports.partialCost')}</Tag>
                    </Tooltip>
                  )}
                </span>
              ),
            },
            { title: t('admin.reports.metrics.orders'), dataIndex: 'orders', width: 80, align: 'right' },
            {
              title: t('admin.reports.metrics.quantity'),
              dataIndex: 'quantity',
              width: 90,
              align: 'right',
              render: (v: number) => f.count.format(v),
            },
            {
              title: t('admin.reports.metrics.netSales'),
              dataIndex: 'netSales',
              width: 150,
              align: 'right',
              render: (v: number) => formatPrice(v),
            },
            {
              title: t('admin.reports.share'),
              key: 'share',
              width: 150,
              render: (_, r) => <ShareBar share={r.share} />,
            },
            {
              title: t('admin.reports.metrics.grossProfit'),
              key: 'profit',
              width: 190,
              align: 'right',
              render: (_, r) => <ProfitCell profit={r.grossProfit} margin={r.grossMargin} />,
            },
          ]}
        />
      </Card>

      <Card title={t('admin.reports.products.categories')}>
        <Table
          size="small"
          rowKey={(r) => r.categoryId ?? 'none'}
          dataSource={data.categories}
          pagination={false}
          scroll={{ x: 640 }}
          locale={{ emptyText: t('admin.reports.empty') }}
          columns={[
            { title: t('admin.reports.products.category'), dataIndex: 'name' },
            {
              title: t('admin.reports.metrics.quantity'),
              dataIndex: 'quantity',
              width: 90,
              align: 'right',
              render: (v: number) => f.count.format(v),
            },
            {
              title: t('admin.reports.metrics.netSales'),
              dataIndex: 'netSales',
              width: 150,
              align: 'right',
              render: (v: number) => formatPrice(v),
            },
            {
              title: t('admin.reports.share'),
              key: 'share',
              width: 150,
              render: (_, r) => <ShareBar share={r.share} />,
            },
            {
              title: t('admin.reports.metrics.grossProfit'),
              key: 'profit',
              width: 190,
              align: 'right',
              render: (_, r) => <ProfitCell profit={r.grossProfit} margin={r.grossMargin} />,
            },
          ]}
        />
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ Khách hàng & kênh

function ChannelTable({ title, rows, firstColumn }: { title: string; rows: ReportChannelRow[]; firstColumn: string }) {
  const { t } = useTranslation();
  return (
    <Card title={title}>
      <Table<ReportChannelRow>
        size="small"
        rowKey="key"
        dataSource={rows}
        pagination={false}
        scroll={{ y: 360 }}
        locale={{ emptyText: t('admin.reports.empty') }}
        columns={[
          { title: firstColumn, dataIndex: 'label' },
          { title: t('admin.reports.metrics.orders'), dataIndex: 'orders', width: 70, align: 'right' },
          {
            title: t('admin.reports.metrics.netSales'),
            dataIndex: 'netSales',
            width: 130,
            align: 'right',
            render: (v: number) => formatPrice(v),
          },
          { title: t('admin.reports.share'), key: 'share', width: 140, render: (_, r) => <ShareBar share={r.share} /> },
        ]}
      />
    </Card>
  );
}

function CustomersTab({ range }: { range: ReportRange }) {
  const { t } = useTranslation();
  const f = useFormatters();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'reports', 'customers', range],
    queryFn: () => reportService.customers(range),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;

  const segment = (key: 'new' | 'returning', customers: number, sales: number) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{t(`admin.reports.customers.${key}`)}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{f.count.format(customers)}</p>
      <p className="mt-1 text-xs text-slate-500">
        {formatPrice(sales)} · {f.percent.format(data.totalNetSales > 0 ? sales / data.totalNetSales : 0)}{' '}
        {t('admin.reports.ofNetSales')}
      </p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {segment('new', data.newCustomers, data.newSales)}
        {segment('returning', data.returningCustomers, data.returningSales)}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title={t('admin.reports.customers.top')}>
          <Table<ReportCustomers['topCustomers'][number]>
            size="small"
            rowKey="userId"
            dataSource={data.topCustomers}
            pagination={false}
            locale={{ emptyText: t('admin.reports.empty') }}
            columns={[
              {
                title: t('admin.reports.customers.customer'),
                key: 'name',
                render: (_, r) => (
                  <>
                    <p className="font-medium">{r.fullName}</p>
                    <p className="text-xs text-slate-500">{r.email}</p>
                  </>
                ),
              },
              { title: t('admin.reports.metrics.orders'), dataIndex: 'orders', width: 70, align: 'right' },
              {
                title: t('admin.reports.metrics.netSales'),
                dataIndex: 'netSales',
                width: 140,
                align: 'right',
                render: (v: number) => formatPrice(v),
              },
            ]}
          />
        </Card>
        <ChannelTable
          title={t('admin.reports.customers.payments')}
          rows={data.payments.map((r) => ({ ...r, label: t(`admin.reports.customers.method.${r.key}`) }))}
          firstColumn={t('admin.reports.customers.method.label')}
        />
        <ChannelTable
          title={t('admin.reports.customers.provinces')}
          rows={data.provinces.map((r) =>
            r.key === 'UNKNOWN' ? { ...r, label: t('admin.reports.customers.unknownProvince') } : r,
          )}
          firstColumn={t('admin.reports.customers.province')}
        />
        <Card title={t('admin.reports.customers.coupons')}>
          <Table<ReportCustomers['coupons'][number]>
            size="small"
            rowKey="code"
            dataSource={data.coupons}
            pagination={false}
            locale={{ emptyText: t('admin.reports.customers.noCoupons') }}
            columns={[
              { title: t('admin.reports.customers.coupon'), dataIndex: 'code', render: (v: string) => <Tag>{v}</Tag> },
              { title: t('admin.reports.metrics.orders'), dataIndex: 'orders', width: 70, align: 'right' },
              {
                title: t('admin.reports.customers.discount'),
                dataIndex: 'discount',
                width: 120,
                align: 'right',
                render: (v: number) => formatPrice(v),
              },
              {
                title: t('admin.reports.metrics.netSales'),
                dataIndex: 'netSales',
                width: 130,
                align: 'right',
                render: (v: number) => formatPrice(v),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Tồn kho

function InventoryTab() {
  const { t, i18n } = useTranslation();
  const f = useFormatters();
  const [params, setParams] = useSearchParams();
  const days = INVENTORY_DAYS.find((d) => String(d) === params.get('days')) ?? 30;
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'reports', 'inventory', days],
    queryFn: () => reportService.inventory(days),
    placeholderData: keepPreviousData,
  });
  if (isError) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (isPending) return <Skeleton active paragraph={{ rows: 10 }} />;

  const name = (r: ReportInventoryRow) => (
    <Link
      to={`${ROUTES.adminInventory}?q=${encodeURIComponent(r.productName)}`}
      className="font-medium text-slate-900 hover:text-brand-600"
    >
      {r.productName}
      {r.variantName && <span className="block text-xs font-normal text-slate-500">{r.variantName}</span>}
    </Link>
  );
  const tile = (label: string, value: ReactNode, extra?: ReactNode) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {extra && <p className="mt-1 text-xs text-slate-500">{extra}</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-slate-600">{t('admin.reports.inventory.window')}</span>
        <Segmented<number>
          value={days}
          onChange={(value) => {
            const next = new URLSearchParams(params);
            if (value === 30) next.delete('days');
            else next.set('days', String(value));
            setParams(next);
          }}
          options={INVENTORY_DAYS.map((value) => ({
            value,
            label: t('admin.reports.inventory.days', { count: value }),
          }))}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {tile(t('admin.reports.inventory.value'), formatPrice(data.stockValue), t('admin.reports.inventory.valueHint'))}
        {tile(t('admin.reports.inventory.quantity'), f.count.format(data.stockQuantity))}
        {tile(
          t('admin.reports.inventory.uncosted'),
          f.count.format(data.uncostedUnits),
          data.uncostedUnits > 0 && <Link to={ROUTES.adminInventory}>{t('admin.reports.inventory.uncostedLink')}</Link>,
        )}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title={t('admin.reports.inventory.runningOut')}>
          <p className="mb-3 text-xs text-slate-500">{t('admin.reports.inventory.runningOutHint', { count: days })}</p>
          <Table<ReportInventoryRow>
            size="small"
            rowKey={(r) => `${r.productId}:${r.variantId ?? ''}`}
            loading={isFetching}
            dataSource={data.runningOut}
            pagination={false}
            locale={{ emptyText: t('admin.reports.inventory.noSales', { count: days }) }}
            columns={[
              { title: t('admin.inventory.product'), key: 'name', render: (_, r) => name(r) },
              { title: t('admin.inventory.stock'), dataIndex: 'stock', width: 70, align: 'right' },
              {
                title: t('admin.reports.inventory.sold', { count: days }),
                dataIndex: 'soldQuantity',
                width: 90,
                align: 'right',
              },
              {
                title: t('admin.reports.inventory.cover'),
                dataIndex: 'daysOfCover',
                width: 110,
                align: 'right',
                render: (v: number) => {
                  const d = Math.floor(v);
                  // Trên 1 năm thì con số không còn ý nghĩa thực tế
                  const label =
                    d > 365
                      ? t('admin.reports.inventory.overYear')
                      : t('admin.reports.inventory.coverDays', { count: d, formatted: f.count.format(d) });
                  return d < 7 ? (
                    <Tag color="red" className="m-0">
                      {label}
                    </Tag>
                  ) : d < 14 ? (
                    <Tag color="orange" className="m-0">
                      {label}
                    </Tag>
                  ) : (
                    label
                  );
                },
              },
            ]}
          />
        </Card>
        <Card title={t('admin.reports.inventory.slow')}>
          <p className="mb-3 text-xs text-slate-500">{t('admin.reports.inventory.slowHint', { count: days })}</p>
          <Table<ReportInventoryRow>
            size="small"
            rowKey={(r) => `${r.productId}:${r.variantId ?? ''}`}
            loading={isFetching}
            dataSource={data.slowMovers}
            pagination={false}
            locale={{ emptyText: t('admin.reports.inventory.noSlow') }}
            columns={[
              { title: t('admin.inventory.product'), key: 'name', render: (_, r) => name(r) },
              { title: t('admin.inventory.stock'), dataIndex: 'stock', width: 70, align: 'right' },
              {
                title: t('admin.reports.inventory.stockValue'),
                dataIndex: 'stockValue',
                width: 130,
                align: 'right',
                render: (v: number | null) =>
                  v == null ? <span className="text-slate-400">{t('admin.reports.noCost')}</span> : formatPrice(v),
              },
              {
                title: t('admin.reports.inventory.lastSold'),
                dataIndex: 'lastSoldAt',
                width: 120,
                render: (v: string | null) =>
                  v ? (
                    formatDate(v, i18n.language)
                  ) : (
                    <span className="text-slate-400">{t('admin.reports.inventory.never')}</span>
                  ),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
