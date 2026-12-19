import { useId, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { barPath, niceScale, SERIES_COLORS, useWidth } from '../../lib/chart';
import type { ReportSeriesPoint } from '../../types';

const HEIGHT = 260;
const MARGIN = { top: 12, right: 8, bottom: 28, left: 56 };
const MAX_BAR_WIDTH = 24;
const BAR_GAP = 2;
const TOOLTIP_WIDTH = 224;

type Props = {
  points: ReportSeriesPoint[];
  shortLabel: (period: string) => string;
  longLabel: (period: string) => string;
  formatTick: (value: number) => string;
  formatMoney: (value: number) => string;
  formatCount: (value: number) => string;
  ariaLabel: string;
};

/**
 * Doanh thu thuần (cột, màu 1) và lãi gộp (đường, màu 2) theo ngày / tháng trên cùng 1 trục tiền.
 * Lãi gộp âm vẫn hiển thị (trục tự mở rộng xuống dưới 0). Rê chuột / phím mũi tên để xem từng kỳ.
 */
export function ProfitChart({ points, shortLabel, longLabel, formatTick, formatMoney, formatCount, ariaLabel }: Props) {
  const { t } = useTranslation();
  const [containerRef, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const liveId = useId();

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const ticks = niceScale(
    Math.min(0, ...points.map((p) => p.grossProfit)),
    Math.max(0, ...points.map((p) => Math.max(p.netSales, p.grossProfit))),
  );
  const yMin = ticks[0];
  const yMax = ticks.at(-1) ?? 1;
  const y = (v: number) => MARGIN.top + plotHeight - ((v - yMin) / (yMax - yMin)) * plotHeight;
  const zero = y(0);
  const band = points.length ? plotWidth / points.length : 0;
  const barWidth = Math.max(1, Math.min(MAX_BAR_WIDTH, band - BAR_GAP));
  const cx = (i: number) => MARGIN.left + band * (i + 0.5);
  // Ẩn bớt nhãn trục x để không chồng chéo (mỗi nhãn cần ~44px)
  const labelEvery = Math.max(1, Math.ceil(44 / Math.max(band, 1)));
  const profitPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${cx(i)},${y(p.grossProfit)}`).join(' ');

  const activePoint = active === null ? null : points[active];
  const tooltipLeft =
    active === null
      ? 0
      : cx(active) + 12 + TOOLTIP_WIDTH > width
        ? Math.max(0, cx(active) - 12 - TOOLTIP_WIDTH)
        : cx(active) + 12;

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

  const colors = { '--series-1': SERIES_COLORS[0], '--series-2': SERIES_COLORS[1] } as CSSProperties;

  return (
    <div style={colors}>
      {/* Chú thích: 2 chuỗi => luôn có, kèm ký hiệu đúng dạng (ô vuông = cột, gạch = đường) */}
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-slate-600">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-sm bg-[var(--series-1)]" />
          {t('admin.reports.metrics.netSales')}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-0.5 w-4 rounded bg-[var(--series-2)]" />
          {t('admin.reports.metrics.grossProfit')}
        </li>
      </ul>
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
                <text
                  x={MARGIN.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-slate-500 text-[11px]"
                >
                  {formatTick(tick)}
                </text>
              </g>
            ))}

            {active !== null && (
              <rect
                x={MARGIN.left + band * active}
                y={MARGIN.top}
                width={band}
                height={plotHeight}
                className="fill-slate-100"
              />
            )}

            {points.map((point, i) => {
              const top = y(point.netSales);
              return (
                <g key={point.period}>
                  {point.netSales > 0 && (
                    <path
                      d={barPath(MARGIN.left + band * i + (band - barWidth) / 2, top, barWidth, zero - top)}
                      fill="var(--series-1)"
                      opacity={active === null || active === i ? 1 : 0.55}
                    />
                  )}
                  {i % labelEvery === 0 && (
                    <text
                      x={cx(i)}
                      y={HEIGHT - MARGIN.bottom + 16}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px]"
                    >
                      {shortLabel(point.period)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Đường lãi gộp 2px; 1 kỳ thì chỉ có điểm */}
            {points.length > 1 && (
              <path
                d={profitPath}
                fill="none"
                stroke="var(--series-2)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {points.map((point, i) =>
              points.length === 1 || active === i ? (
                <circle
                  key={point.period}
                  cx={cx(i)}
                  cy={y(point.grossProfit)}
                  r={4}
                  fill="var(--series-2)"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              ) : null,
            )}

            {/* Vùng nhận chuột phủ cả chiều cao từng kỳ */}
            {points.map((point, i) => (
              <rect
                key={point.period}
                x={MARGIN.left + band * i}
                y={MARGIN.top}
                width={band}
                height={plotHeight}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
              />
            ))}
          </svg>
        )}

        {activePoint && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
            style={{ left: tooltipLeft, width: TOOLTIP_WIDTH }}
          >
            <p className="mb-1 font-semibold text-slate-900">{longLabel(activePoint.period)}</p>
            {(
              [
                ['netSales', formatMoney(activePoint.netSales), 'var(--series-1)'],
                ['grossProfit', formatMoney(activePoint.grossProfit), 'var(--series-2)'],
                ['cogs', formatMoney(activePoint.cogs), null],
                ['orders', formatCount(activePoint.orders), null],
              ] as const
            ).map(([key, value, color]) => (
              <p key={key} className="flex items-center justify-between gap-4 text-slate-600">
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden
                    className="inline-block size-2 rounded-sm"
                    style={{ background: color ?? 'transparent' }}
                  />
                  {t(`admin.reports.metrics.${key}`)}
                </span>
                <span className="font-medium text-slate-900">{value}</span>
              </p>
            ))}
          </div>
        )}

        <p id={liveId} className="sr-only" aria-live="polite">
          {activePoint
            ? `${longLabel(activePoint.period)}: ${t('admin.reports.metrics.netSales')} ${formatMoney(activePoint.netSales)}, ${t('admin.reports.metrics.grossProfit')} ${formatMoney(activePoint.grossProfit)}`
            : ''}
        </p>
      </div>
    </div>
  );
}
