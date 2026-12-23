import { useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Eye,
  EyeOff,
  TrendingUp,
} from 'lucide-react';
import type { FinancialYearSummary, ProcessedFilingsResult } from '../lib/index.js';
import {
  findAnomalousYears,
  formatMoney,
  formatOriginalFigure,
  formatPct,
  getUnverifiedScaleReference,
  type DisplayUnit,
} from '../utils/storyFormat.js';

type ChartMode = 'revenue_profit' | 'profit_margin';
type TrendMetric = 'revenue' | 'profit';

interface FinancialChartsProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  showReferenceScale: boolean;
  onToggleReferenceScale: () => void;
  onJumpToFinding: (findingId: string) => void;
}

interface ChartPoint {
  idx: number;
  x: number;
  y: number;
  value: number;
}

interface AreaPaths {
  positive: string;
  negative: string;
}

function niceMax(value: number): number {
  if (value <= 0) return 10;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  if (normalized <= 1) return 1 * magnitude;
  if (normalized <= 1.25) return 1.25 * magnitude;
  if (normalized <= 1.5) return 1.5 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 3) return 3 * magnitude;
  if (normalized <= 4) return 4 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  if (normalized <= 6) return 6 * magnitude;
  if (normalized <= 8) return 8 * magnitude;
  return 10 * magnitude;
}

function niceAxisRange(values: number[]): {
  min: number;
  max: number;
  ticks: number[];
} {
  const maxVal = Math.max(0, ...values);
  const minVal = Math.min(0, ...values);

  if (maxVal === 0 && minVal === 0) {
    return { min: 0, max: 10, ticks: [0, 5, 10] };
  }

  const max = maxVal > 0 ? niceMax(maxVal * 1.12) : 0;
  const min = minVal < 0 ? -niceMax(Math.abs(minVal) * 1.25) : 0;
  const steps = 4;
  const span = max - min;
  const step = span / steps;
  const ticks = Array.from({ length: steps + 1 }, (_, i) => min + step * i);
  if (min < 0 && max > 0 && !ticks.some((t) => Math.abs(t) < span * 0.04)) {
    ticks.push(0);
    ticks.sort((a, b) => a - b);
  }
  return { min, max, ticks };
}

function shortFyLabel(fy: string): string {
  return fy.length === 7 ? `'${fy.slice(2)}` : fy;
}

function buildAreaPaths(points: ChartPoint[], zeroY: number): AreaPaths {
  let positive = '';
  let negative = '';
  let run: ChartPoint[] = [];
  let runSign = 0;

  const addRun = (pts: ChartPoint[], sign: number) => {
    if (pts.length < 2) return;
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (!first || !last) return;
    const d = `M ${first.x.toFixed(2)} ${zeroY.toFixed(2)} ${pts
      .map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(' ')} L ${last.x.toFixed(2)} ${zeroY.toFixed(2)} Z`;
    if (sign > 0) {
      positive += ` ${d}`;
    } else {
      negative += ` ${d}`;
    }
  };

  for (const point of points) {
    const sign = point.value >= 0 ? 1 : -1;
    if (run.length === 0) {
      run = [point];
      runSign = sign;
      continue;
    }
    if (sign === runSign) {
      run.push(point);
      continue;
    }
    const previous = run[run.length - 1];
    if (!previous) continue;
    const total = Math.abs(previous.value) + Math.abs(point.value);
    const fraction = total === 0 ? 0 : Math.abs(previous.value) / total;
    const crossX = previous.x + (point.x - previous.x) * fraction;
    const crossing: ChartPoint = {
      idx: point.idx,
      x: crossX,
      y: zeroY,
      value: 0,
    };
    addRun([...run, crossing], runSign);
    run = [crossing, point];
    runSign = sign;
  }
  addRun(run, runSign);

  return { positive: positive.trim(), negative: negative.trim() };
}

interface TrendChartProps {
  metric: TrendMetric;
  years: FinancialYearSummary[];
  unit: DisplayUnit;
  hoveredIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
  anomalousYears: Set<string>;
  referenceScaleMap: Map<
    string,
    { revenueLakhs: number; profitLakhs: number | null; filingId: string }
  >;
  showReferenceScale: boolean;
}

function TrendChart({
  metric,
  years,
  unit,
  hoveredIdx,
  onHoverIdx,
  anomalousYears,
  referenceScaleMap,
  showReferenceScale,
}: TrendChartProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(320);
  const rawId = useId();
  const gradientId = `chart-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const missingPatternId = `${gradientId}-missing`;

  useLayoutEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const next = Math.floor(el.getBoundingClientRect().width);
      if (next > 0) setWidth(next);
    };
    measure();
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next && next > 0) setWidth(Math.floor(next));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isCompact = width < 420;
  const svgHeight = isCompact ? 200 : 224;
  const padTop = 24;
  const padRight = 14;
  const padBottom = 32;
  const padLeft = width < 360 ? 46 : 52;
  const plotW = Math.max(120, width - padLeft - padRight);
  const plotH = svgHeight - padTop - padBottom;
  const slotW = plotW / Math.max(1, years.length);
  const xOf = (idx: number) => padLeft + slotW * (idx + 0.5);

  const scalingValues: number[] = [];
  for (const fy of years) {
    if (fy.status !== 'reported') continue;
    const val = metric === 'revenue' ? fy.revenueLakhs : fy.profitLakhs;
    if (val !== null) scalingValues.push(val);
    if (showReferenceScale) {
      const ref = referenceScaleMap.get(fy.financialYear);
      const refVal = ref
        ? metric === 'revenue'
          ? ref.revenueLakhs
          : ref.profitLakhs
        : null;
      if (refVal !== null && refVal !== undefined) scalingValues.push(refVal);
    }
  }

  const { min, max, ticks } = niceAxisRange(scalingValues);
  const range = max - min || 1;
  const yOf = (value: number) => padTop + ((max - value) / range) * plotH;
  const zeroY = yOf(0);

  const segments: ChartPoint[][] = [];
  const pointByIndex = new Map<number, ChartPoint>();
  let currentSegment: ChartPoint[] = [];
  years.forEach((fy, idx) => {
    if (fy.status === 'reported') {
      const value = metric === 'revenue' ? fy.revenueLakhs : fy.profitLakhs;
      if (value !== null) {
        const point: ChartPoint = {
          idx,
          x: xOf(idx),
          y: yOf(value),
          value,
        };
        currentSegment.push(point);
        pointByIndex.set(idx, point);
        return;
      }
    }
    if (currentSegment.length > 0) {
      segments.push(currentSegment);
      currentSegment = [];
    }
  });
  if (currentSegment.length > 0) segments.push(currentSegment);

  const linePath = segments
    .map((segment) => {
      if (segment.length < 2) return '';
      return segment
        .map(
          (point, i) =>
            `${i === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
        )
        .join(' ');
    })
    .filter(Boolean)
    .join(' ');

  const positiveArea = segments
    .map((segment) => buildAreaPaths(segment, zeroY).positive)
    .filter(Boolean)
    .join(' ');
  const negativeArea = segments
    .map((segment) => buildAreaPaths(segment, zeroY).negative)
    .filter(Boolean)
    .join(' ');

  const formatAxisTick = (value: number): string => {
    if (Math.abs(value) < 1e-6) return '0';
    const converted = unit === 'crores' ? value / 100 : value;
    const suffix = unit === 'crores' ? 'Cr' : 'L';
    const abs = Math.abs(converted);
    const sign = converted < 0 ? '−' : '';
    const digits =
      abs >= 1000
        ? abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })
        : abs >= 100
          ? abs.toFixed(0)
          : abs >= 10
            ? abs.toFixed(abs % 1 === 0 ? 0 : 1)
            : abs.toFixed(abs % 1 === 0 ? 0 : 2);
    return `${sign}₹${digits}${suffix}`;
  };

  const title = metric === 'revenue' ? 'Revenue Trend' : 'Profit Trend';
  const subtitle =
    metric === 'revenue'
      ? 'Reported revenue normalized to a common unit'
      : 'Reported net profit and loss by financial year';
  const lineColor = metric === 'revenue' ? '#17664d' : '#059669';
  const dotColor = metric === 'revenue' ? '#12523f' : '#059669';
  const labelStep = slotW < 31 ? 2 : 1;

  return (
    <div
      ref={wrapperRef}
      className="min-w-0 w-full max-w-full overflow-hidden rounded-2xl border border-brand-100/70 bg-brand-50/25 p-3 sm:p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-sm ${
                metric === 'revenue' ? 'bg-brand-700' : 'bg-emerald-600'
              }`}
              aria-hidden="true"
            />
            <h3 className="font-display text-sm font-bold tracking-tight text-brand-950">
              {title}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
            {subtitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-brand-100">
          {unit === 'crores' ? '₹ Crores' : '₹ Lakhs'}
        </span>
      </div>

      <div className="mt-2 overflow-hidden">
        <svg
          width={width}
          height={svgHeight}
          viewBox={`0 0 ${width} ${svgHeight}`}
          role="img"
          aria-label={`${title} line chart of normalized annual ${metric === 'revenue' ? 'revenue' : 'profit and loss'}`}
          className="block h-auto w-full max-w-full select-none"
          onMouseLeave={() => onHoverIdx(null)}
        >
          <defs>
            <linearGradient id={`${gradientId}-pos`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={`${gradientId}-neg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.22" />
            </linearGradient>
            <pattern
              id={missingPatternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeOpacity="0.35"
              />
            </pattern>
          </defs>

          {ticks.map((tick, i) => {
            const y = yOf(tick);
            const isZero = Math.abs(tick) < 1e-6;
            const hideCrampedLabel =
              !isZero && min < 0 && max > 0 && Math.abs(y - zeroY) < 12;
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={isZero ? '#94a3b8' : '#e2e8f0'}
                  strokeWidth={isZero ? 1.2 : 1}
                  strokeDasharray={isZero ? undefined : '3 3'}
                />
                {!hideCrampedLabel && (
                  <text
                    x={padLeft - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className={`text-[9.5px] tabular-nums ${
                      isZero
                        ? 'fill-slate-700 font-semibold'
                        : 'fill-slate-500'
                    }`}
                  >
                    {formatAxisTick(tick)}
                  </text>
                )}
              </g>
            );
          })}

          {positiveArea && (
            <path d={positiveArea} fill={`url(#${gradientId}-pos)`} />
          )}
          {metric === 'profit' && negativeArea && (
            <path d={negativeArea} fill={`url(#${gradientId}-neg)`} />
          )}

          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={lineColor}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {years.map((fy, idx) => {
            const slotLeft = padLeft + slotW * idx;
            const centerX = xOf(idx);
            const isHovered = hoveredIdx === idx;
            const isAnomaly = anomalousYears.has(fy.financialYear);
            const point = pointByIndex.get(idx) ?? null;
            const reference = referenceScaleMap.get(fy.financialYear);
            const refValue = reference
              ? metric === 'revenue'
                ? reference.revenueLakhs
                : reference.profitLakhs
              : null;
            const showXLabel =
              idx % labelStep === 0 ||
              idx === years.length - 1 ||
              isHovered;

            return (
              <g
                key={fy.financialYear}
                className="cursor-pointer"
                onMouseEnter={() => onHoverIdx(idx)}
                onClick={() => onHoverIdx(isHovered ? null : idx)}
              >
                {isHovered && (
                  <rect
                    x={slotLeft + 1}
                    y={padTop - 5}
                    width={Math.max(2, slotW - 2)}
                    height={plotH + 10}
                    rx={6}
                    fill="rgba(18, 82, 63, 0.06)"
                  />
                )}

                {fy.status === 'missing' && (
                  <>
                    <rect
                      x={slotLeft + Math.min(4, slotW * 0.12)}
                      y={padTop}
                      width={Math.max(8, slotW - Math.min(8, slotW * 0.24))}
                      height={plotH}
                      rx={5}
                      fill={`url(#${missingPatternId})`}
                      stroke="#f59e0b"
                      strokeOpacity="0.55"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={centerX}
                      y={zeroY - 8}
                      textAnchor="middle"
                      className="fill-amber-800 text-[8px] font-semibold"
                    >
                      Missing
                    </text>
                  </>
                )}

                {showReferenceScale &&
                  refValue !== null &&
                  refValue !== undefined && (
                    <>
                      <line
                        x1={centerX}
                        y1={zeroY}
                        x2={centerX}
                        y2={yOf(refValue)}
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                      <circle
                        cx={centerX}
                        cy={yOf(refValue)}
                        r={4.5}
                        fill="#fffbeb"
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="3 2"
                      />
                    </>
                  )}

                {point && (
                  <>
                    {isAnomaly && (
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={7}
                        fill="none"
                        stroke="#dc2626"
                        strokeWidth={1.5}
                      />
                    )}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isHovered ? 4.6 : 3.2}
                      fill={
                        metric === 'profit' && point.value < 0
                          ? '#dc2626'
                          : isAnomaly
                            ? '#b91c1c'
                            : dotColor
                      }
                      stroke="#ffffff"
                      strokeWidth={1.6}
                    />
                    {(isHovered ||
                      (!isCompact && idx === years.length - 1)) && (
                      <text
                        x={
                          idx === 0
                            ? point.x + 2
                            : idx === years.length - 1
                              ? point.x - 2
                              : point.x
                        }
                        y={
                          point.value >= 0
                            ? point.y - (isAnomaly ? 11 : 9)
                            : point.y + (isAnomaly ? 17 : 14)
                        }
                        textAnchor={
                          idx === 0
                            ? 'start'
                            : idx === years.length - 1
                              ? 'end'
                              : 'middle'
                        }
                        className={`text-[8.5px] font-semibold tabular-nums ${
                          point.value < 0
                            ? 'fill-red-700'
                            : 'fill-brand-900'
                        }`}
                      >
                        {formatMoney(point.value, unit, { compact: true })}
                      </text>
                    )}
                  </>
                )}

                {showXLabel && (
                  <text
                    x={centerX}
                    y={svgHeight - 9}
                    textAnchor="middle"
                    className={`text-[8.5px] tabular-nums sm:text-[9.5px] ${
                      isHovered
                        ? 'fill-brand-800 font-bold'
                        : fy.status === 'missing'
                          ? 'fill-amber-800 font-semibold'
                          : isAnomaly
                            ? 'fill-red-700 font-semibold'
                            : 'fill-slate-500 font-medium'
                    }`}
                  >
                    {slotW < 42 ? shortFyLabel(fy.financialYear) : fy.financialYear}
                  </text>
                )}

                <rect
                  x={slotLeft}
                  y={padTop}
                  width={Math.max(1, slotW)}
                  height={plotH}
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function FinancialCharts({
  result,
  unit,
  onUnitChange,
  showReferenceScale,
  onToggleReferenceScale,
  onJumpToFinding,
}: FinancialChartsProps) {
  const [mode, setMode] = useState<ChartMode>('revenue_profit');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const years = result.financialYears;
  const anomalousYears = findAnomalousYears(result);
  const referenceScaleMap = getUnverifiedScaleReference(result);
  const hasReferenceScale = referenceScaleMap.size > 0;

  if (years.length === 0) {
    return null;
  }

  const activeFy: FinancialYearSummary | null =
    hoveredIdx !== null ? (years[hoveredIdx] ?? null) : null;
  const activeRef = activeFy
    ? referenceScaleMap.get(activeFy.financialYear)
    : undefined;
  const activeIsAnomaly = activeFy
    ? anomalousYears.has(activeFy.financialYear)
    : false;

  return (
    <section
      id="financials"
      className="rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Financial Trajectory</span>
          </div>
          <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
            {mode === 'revenue_profit'
              ? 'Revenue & Profit Trends'
              : 'Net Profit & Loss Trend'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            All reported currencies normalized to{' '}
            <span className="font-semibold text-brand-800">
              {unit === 'crores' ? '₹ crores' : '₹ lakhs'}
            </span>
            . Tap or hover any year to inspect original reported units and linked
            findings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Chart metric view"
            className="inline-flex rounded-full border border-brand-100 bg-brand-50/60 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'revenue_profit'}
              onClick={() => setMode('revenue_profit')}
              className={`rounded-full px-2.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                mode === 'revenue_profit'
                  ? 'bg-white text-brand-800 shadow-xs ring-1 ring-brand-100'
                  : 'text-slate-500 hover:text-brand-900'
              }`}
            >
              Revenue &amp; Profit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'profit_margin'}
              onClick={() => setMode('profit_margin')}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                mode === 'profit_margin'
                  ? 'bg-white text-brand-800 shadow-xs ring-1 ring-brand-100'
                  : 'text-slate-500 hover:text-brand-900'
              }`}
            >
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              Profit / Loss
            </button>
          </div>

          <div
            role="group"
            aria-label="Display unit"
            className="inline-flex rounded-full border border-brand-100 bg-brand-50/60 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => onUnitChange('lakhs')}
              className={`rounded-full px-2.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                unit === 'lakhs'
                  ? 'bg-white text-brand-800 shadow-xs ring-1 ring-brand-100'
                  : 'text-slate-500 hover:text-brand-900'
              }`}
            >
              ₹ Lakhs
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('crores')}
              className={`rounded-full px-2.5 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                unit === 'crores'
                  ? 'bg-white text-brand-800 shadow-xs ring-1 ring-brand-100'
                  : 'text-slate-500 hover:text-brand-900'
              }`}
            >
              ₹ Crores
            </button>
          </div>

          {hasReferenceScale && (
            <button
              type="button"
              onClick={onToggleReferenceScale}
              aria-pressed={showReferenceScale}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                showReferenceScale
                  ? 'border-amber-400 bg-amber-50 text-amber-900'
                  : 'border-brand-100 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50/50'
              }`}
              title="Overlay unverified ×100 reference outline without altering data"
            >
              {showReferenceScale ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Compare ×100 ref</span>
            </button>
          )}
        </div>
      </div>

      {showReferenceScale && hasReferenceScale && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <span className="font-semibold">
              Unverified reference overlay active:
            </span>{' '}
            The dashed amber marker shows what the flagged filing would look like
            if its numeric figure were in crores (×100). This is strictly a visual
            sanity check — underlying processed data and totals remain{' '}
            <span className="font-semibold">unchanged as reported</span>.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
        {mode === 'revenue_profit' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-brand-700" aria-hidden="true" />
            Revenue
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600" aria-hidden="true" />
          Profit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-red-600" aria-hidden="true" />
          Loss
        </span>
        {years.some((fy) => fy.status === 'missing') && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="missing-hatch h-2.5 w-3.5 rounded-[2px] border border-dashed border-amber-400"
              aria-hidden="true"
            />
            Missing filing (no data invented)
          </span>
        )}
        {anomalousYears.size > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border-2 border-red-600 bg-red-50"
              aria-hidden="true"
            />
            Unverified anomaly
          </span>
        )}
        {showReferenceScale && hasReferenceScale && (
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
            <span
              className="h-2.5 w-3 rounded-[2px] border border-dashed border-amber-600 bg-amber-100/50"
              aria-hidden="true"
            />
            Hypothetical ×100 (unverified)
          </span>
        )}
      </div>

      <div
        className={`mt-3 grid grid-cols-1 gap-3 ${
          mode === 'revenue_profit' ? 'lg:grid-cols-2' : ''
        }`}
      >
        {mode === 'revenue_profit' && (
          <TrendChart
            metric="revenue"
            years={years}
            unit={unit}
            hoveredIdx={hoveredIdx}
            onHoverIdx={setHoveredIdx}
            anomalousYears={anomalousYears}
            referenceScaleMap={referenceScaleMap}
            showReferenceScale={showReferenceScale}
          />
        )}
        <TrendChart
          metric="profit"
          years={years}
          unit={unit}
          hoveredIdx={hoveredIdx}
          onHoverIdx={setHoveredIdx}
          anomalousYears={anomalousYears}
          referenceScaleMap={referenceScaleMap}
          showReferenceScale={showReferenceScale}
        />
      </div>

      <div
        aria-live="polite"
        className="mt-3 rounded-2xl border border-brand-100 bg-brand-50/40 px-4 py-3 text-xs"
      >
        {activeFy ? (
          activeFy.status === 'missing' ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-display font-bold text-amber-800">
                  FY {activeFy.financialYear} — Missing Accounts Filing
                </span>
                <p className="mt-0.5 text-slate-600">
                  No figures were invented or interpolated. Year-over-year change
                  for the following year is left blank.
                </p>
              </div>
              {activeFy.findingIds[0] && (
                <button
                  type="button"
                  onClick={() => onJumpToFinding(activeFy.findingIds[0]!)}
                  className="rounded-md bg-amber-100 px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-200"
                >
                  View finding {activeFy.findingIds[0]}
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-brand-950">
                    FY {activeFy.financialYear}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 ring-1 ring-brand-100">
                    {activeFy.activeFilingId}
                  </span>
                  {activeFy.isRevised && (
                    <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                      Revised
                    </span>
                  )}
                  {activeIsAnomaly && (
                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                      Unverified outlier
                    </span>
                  )}
                </div>
                <p className="text-slate-600 tabular-nums">
                  Revenue:{' '}
                  <strong className="text-brand-950">
                    {formatMoney(activeFy.revenueLakhs, unit)}
                  </strong>{' '}
                  <span className="text-slate-400">
                    (reported{' '}
                    {formatOriginalFigure(
                      activeFy.originalRevenue,
                      activeFy.originalUnit,
                    )}
                    )
                  </span>
                  {' · '}Profit:{' '}
                  <strong
                    className={
                      activeFy.profitLakhs !== null && activeFy.profitLakhs < 0
                        ? 'text-red-700'
                        : 'text-brand-700'
                    }
                  >
                    {formatMoney(activeFy.profitLakhs, unit)}
                  </strong>{' '}
                  {activeFy.profitMarginPct !== null && (
                    <span className="text-slate-500">
                      ({formatPct(activeFy.profitMarginPct)} margin)
                    </span>
                  )}
                </p>
                {activeRef && showReferenceScale && (
                  <p className="text-amber-800 tabular-nums">
                    Unverified ×100 ref only:{' '}
                    {formatMoney(activeRef.revenueLakhs, unit)} revenue /{' '}
                    {formatMoney(activeRef.profitLakhs, unit)} profit (NOT
                    applied).
                  </p>
                )}
              </div>
              {activeFy.findingIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeFy.findingIds.map((fid) => (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => onJumpToFinding(fid)}
                      className="rounded-md bg-white px-2 py-1 font-mono text-[10px] font-semibold text-brand-800 ring-1 ring-brand-100 hover:bg-brand-50"
                    >
                      {fid}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500">
            <span>
              Hover or tap anywhere on a chart to see that year&apos;s original
              reported unit, normalized value, margin, and linked findings.
            </span>
            {result.summary.bestRevenueYear && (
              <span className="tabular-nums text-[11px]">
                Peak reported rev:{' '}
                <strong className="text-brand-800">
                  FY {result.summary.bestRevenueYear.financialYear} (
                  {formatMoney(result.summary.bestRevenueYear.revenueLakhs, unit)})
                </strong>
              </span>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
