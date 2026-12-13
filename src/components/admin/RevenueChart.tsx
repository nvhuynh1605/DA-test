import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Card, Empty, Segmented, Skeleton, Table } from 'antd';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '../../lib/format';
import { adminService } from '../../services/admin';
import type { RevenueGroupBy, RevenuePoint } from '../../types';
import { LoadError } from '../ui/LoadError';

type Range = '7d' | '30d' | '12m';
type Metric = 'revenue' | 'orders';
type View = 'chart' | 'table';

const HEIGHT = 240;
const MARGIN = { top: 12, right: 8, bottom: 28, left: 52 };
const MAX_BAR_WIDTH = 24;
const BAR_GAP = 2;
const RADIUS = 4;

/** Ngày hôm nay - n ngày, dạng yyyy-MM-dd theo giờ máy */
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function rangeParams(range: Range): { groupBy: RevenueGroupBy; from?: string } {
  if (range === '7d') return { groupBy: 'DAY', from: daysAgo(6) };
  if (range === '30d') return { groupBy: 'DAY' };
  return { groupBy: 'MONTH' };
}

/** "2026-12-01" => Date (giờ địa phương, tránh lệch múi giờ khi parse ISO) */
function parsePeriod(period: string) {
  const [y, m, d] = period.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Bước chia trục y "đẹp": 1, 2, 2.5, 5 × 10^n */
function niceTicks(max: number, count = 4) {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * power).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v < max + step; v += step) ticks.push(v);
  return ticks;
}

/** Cột bo tròn 4px ở đỉnh, đáy vuông nằm trên trục */
function barPath(x: number, y: number, width: number, height: number) {
  const r = Math.min(RADIUS, width / 2, height);
  const bottom = y + height;
  return [
    `M${x},${bottom}`,
    `V${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `H${x + width - r}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `V${bottom}`,
    'Z',
  ].join(' ');
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Biểu đồ cột doanh thu / số đơn theo ngày hoặc tháng trên trang tổng quan quản trị */
export function RevenueChart() {
  const { t, i18n } = useTranslation();
  const [range, setRange] = useState<Range>('30d');
  const [metric, setMetric] = useState<Metric>('revenue');
  const [view, setView] = useState<View>('chart');

  const params = rangeParams(range);
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['admin', 'stats', 'revenue', range],
    queryFn: () => adminService.revenue(params),
    placeholderData: keepPreviousData,
  });

  const locale = i18n.language === 'en' ? 'en-GB' : 'vi-VN';
  const formatters = useMemo(() => {
    const day = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
    const dayLong = new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const month = new Intl.DateTimeFormat(locale, { month: '2-digit', year: '2-digit' });
    const monthLong = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    const count = new Intl.NumberFormat(locale);
    return { day, dayLong, month, monthLong, compact, count };
  }, [locale]);

  const groupBy = data?.groupBy ?? params.groupBy;
  const shortLabel = (period: string) =>
    (groupBy === 'MONTH' ? formatters.month : formatters.day).format(parsePeriod(period));
  const longLabel = (period: string) =>
    (groupBy === 'MONTH' ? formatters.monthLong : formatters.dayLong).format(parsePeriod(period));
  const formatValue = (m: Metric, v: number) => (m === 'revenue' ? formatPrice(v) : formatters.count.format(v));

  return (
    <Card title={t('admin.dashboard.chart.title')}>
      {/* Bộ lọc nằm trên một hàng phía trên biểu đồ */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<Range>
          value={range}
          onChange={setRange}
          options={[
            { value: '7d', label: t('admin.dashboard.chart.range7') },
            { value: '30d', label: t('admin.dashboard.chart.range30') },
            { value: '12m', label: t('admin.dashboard.chart.range12m') },
          ]}
        />
        <Segmented<Metric>
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'revenue', label: t('admin.dashboard.chart.revenue') },
            { value: 'orders', label: t('admin.dashboard.chart.orders') },
          ]}
        />
        <Segmented<View>
          className="ml-auto"
          value={view}
          onChange={setView}
          options={[
            { value: 'chart', label: t('admin.dashboard.chart.viewChart') },
            { value: 'table', label: t('admin.dashboard.chart.viewTable') },
          ]}
        />
      </div>

      {isPending ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : isError ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <div className={`transition-opacity ${isPlaceholderData ? 'opacity-50' : ''}`} aria-busy={isPlaceholderData}>
          <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-2">
            <div>
              <dt className="text-xs text-slate-500">
                {t('admin.dashboard.chart.revenue')} · {t('admin.dashboard.chart.revenueHint')}
              </dt>
              <dd className="text-xl font-bold text-slate-900">{formatPrice(data.totalRevenue)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">
                {t('admin.dashboard.chart.orders')} · {t('admin.dashboard.chart.ordersHint')}
              </dt>
              <dd className="text-xl font-bold text-slate-900">{formatters.count.format(data.totalOrders)}</dd>
            </div>
          </dl>

          {data.totalOrders === 0 && data.totalRevenue === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('admin.dashboard.chart.empty')} />
          ) : view === 'chart' ? (
            <BarChart
              points={data.points}
              metric={metric}
              shortLabel={shortLabel}
              longLabel={longLabel}
              formatTick={(v) => formatters.compact.format(v)}
              formatValue={formatValue}
              ariaLabel={t('admin.dashboard.chart.ariaLabel', {
                metric: t(`admin.dashboard.chart.${metric}`).toLowerCase(),
                from: longLabel(data.points[0]?.period ?? data.from),
                to: longLabel(data.points.at(-1)?.period ?? data.to),
              })}
            />
          ) : (
            <Table<RevenuePoint>
              size="small"
              rowKey="period"
              pagination={false}
              scroll={{ y: 320 }}
              dataSource={[...data.points].reverse()}
              columns={[
                { title: t('admin.dashboard.chart.period'), dataIndex: 'period', render: (p: string) => longLabel(p) },
                {
                  title: t('admin.dashboard.chart.revenue'),
                  dataIndex: 'revenue',
                  align: 'right',
                  render: (v: number) => formatPrice(v),
                },
                {
                  title: t('admin.dashboard.chart.orders'),
                  dataIndex: 'orders',
                  align: 'right',
                  render: (v: number) => formatters.count.format(v),
                },
              ]}
            />
          )}
        </div>
      )}
    </Card>
  );
}

type BarChartProps = {
  points: RevenuePoint[];
  metric: Metric;
  shortLabel: (period: string) => string;
  longLabel: (period: string) => string;
  formatTick: (value: number) => string;
  formatValue: (metric: Metric, value: number) => string;
  ariaLabel: string;
};

function BarChart({ points, metric, shortLabel, longLabel, formatTick, formatValue, ariaLabel }: BarChartProps) {
  const { t } = useTranslation();
  const [containerRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const liveId = useId();

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const values = points.map((p) => p[metric]);
  const ticks = niceTicks(Math.max(...values, 0));
  const yMax = ticks.at(-1) ?? 1;
  const band = points.length ? plotWidth / points.length : 0;
  const barWidth = Math.max(1, Math.min(MAX_BAR_WIDTH, band - BAR_GAP));
  const y = (v: number) => MARGIN.top + plotHeight - (v / yMax) * plotHeight;

  // Ẩn bớt nhãn trục x để không chồng chéo (mỗi nhãn cần ~44px)
  const labelEvery = Math.max(1, Math.ceil(44 / Math.max(band, 1)));

  const activePoint = active === null ? null : points[active];

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!points.length) return;
    const last = points.length - 1;
    const keys: Record<string, number> = {
      ArrowRight: active === null ? 0 : Math.min(last, active + 1),
      ArrowLeft: active === null ? last : Math.max(0, active - 1),
      Home: 0,
      End: last,
    };
    if (e.key in keys) {
      e.preventDefault();
      setActive(keys[e.key]);
    } else if (e.key === 'Escape') {
      setActive(null);
    }
  };

  // Tooltip đặt cạnh cột (bên phải, hoặc bên trái nếu sát mép) để không che cột đang xem
  const TOOLTIP_WIDTH = 208;
  const center = active === null ? 0 : MARGIN.left + band * (active + 0.5);
  const tooltipLeft = center + 12 + TOOLTIP_WIDTH > width ? Math.max(0, center - 12 - TOOLTIP_WIDTH) : center + 12;

  return (
    <div ref={containerRef} className="relative w-full" onMouseLeave={() => setActive(null)}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="group"
          aria-label={ariaLabel}
          aria-describedby={liveId}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className="block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {/* Lưới ngang mảnh, nhạt; nhãn trục y rút gọn */}
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke={tick === 0 ? '#cbd5e1' : '#f1f5f9'}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[11px]">
                {formatTick(tick)}
              </text>
            </g>
          ))}

          {points.map((point, i) => {
            const value = point[metric];
            const x = MARGIN.left + band * i + (band - barWidth) / 2;
            const top = y(value);
            const height = MARGIN.top + plotHeight - top;
            const isActive = active === i;
            return (
              <g key={point.period}>
                {isActive && (
                  <rect
                    x={MARGIN.left + band * i}
                    y={MARGIN.top}
                    width={band}
                    height={plotHeight}
                    className="fill-slate-100"
                  />
                )}
                {value > 0 && (
                  <path
                    d={barPath(x, top, barWidth, height)}
                    fill={isActive ? 'var(--color-brand-700)' : 'var(--color-brand-600)'}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text
                    x={MARGIN.left + band * (i + 0.5)}
                    y={HEIGHT - MARGIN.bottom + 16}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px]"
                  >
                    {shortLabel(point.period)}
                  </text>
                )}
                {/* Vùng nhận chuột phủ cả chiều cao, lớn hơn cột */}
                <rect
                  x={MARGIN.left + band * i}
                  y={MARGIN.top}
                  width={band}
                  height={plotHeight}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                />
              </g>
            );
          })}
        </svg>
      )}

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-52 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
          style={{ left: tooltipLeft }}
        >
          <p className="mb-1 font-semibold text-slate-900">{longLabel(activePoint.period)}</p>
          {(['revenue', 'orders'] as const).map((m) => (
            <p key={m} className="flex items-center justify-between gap-4 text-slate-600">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                {m === metric && <span aria-hidden className="inline-block size-2 rounded-sm bg-brand-600" />}
                {t(`admin.dashboard.chart.${m}`)}
              </span>
              <span className="font-medium text-slate-900">{formatValue(m, activePoint[m])}</span>
            </p>
          ))}
        </div>
      )}

      <p id={liveId} className="sr-only" aria-live="polite">
        {activePoint
          ? `${longLabel(activePoint.period)}: ${t('admin.dashboard.chart.revenue')} ${formatValue('revenue', activePoint.revenue)}, ${t('admin.dashboard.chart.orders')} ${formatValue('orders', activePoint.orders)}`
          : ''}
      </p>
    </div>
  );
}
