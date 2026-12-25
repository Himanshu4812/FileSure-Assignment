import { useId, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, Eye, EyeOff } from 'lucide-react';
import type { FinancialYearSummary, ProcessedFilingsResult } from '../lib/index.js';
import {
  findAnomalousYears,
  formatMoney,
  formatOriginalFigure,
  formatPct,
  getUnverifiedScaleReference,
  type DisplayUnit,
} from '../utils/storyFormat.js';
import { ChapterHeader } from './RedesignPrimitives.tsx';

type ChartMode = 'revenue_profit' | 'profit_margin';
type TrendMetric = 'revenue' | 'profit';

interface FinancialChartsProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  showReferenceScale: boolean;
  onToggleReferenceScale: () => void;
  onJumpToFinding: (findingId: string) => void;
  selectedYear?: string | null;
  onSelectYear?: (fy: string | null) => void;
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
    if (sign > 0) positive += ` ${d}`;
    else negative += ` ${d}`;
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
  activeIdx: number | null;
  onActiveIdx: (idx: number | null) => void;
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
  activeIdx,
  onActiveIdx,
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
  const svgHeight = isCompact ? 220 : 252;
  const padTop = 26;
  const padRight = 16;
  const padBottom = 34;
  const padLeft = width < 360 ? 50 : 58;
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

  const lineColor = metric === 'revenue' ? '#b983e6' : '#c4b5fd';
  const labelStep = slotW < 34 ? 2 : 1;

  return (
    <div
      ref={wrapperRef}
      className="min-w-0 w-full overflow-hidden border-t border-b border-white/20 py-4 chart-flash"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] text-canvas/80">
          <span
            className="inline-block h-[3px] w-5 rounded-full"
            style={{ backgroundColor: lineColor }}
            aria-hidden="true"
          />
          <span>{metric === 'revenue' ? 'Revenue' : 'Profit & Loss'}</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-canvas/60">
          {unit === 'crores' ? '₹ Crores' : '₹ Lakhs'}
        </span>
      </div>

      <svg
        width={width}
        height={svgHeight}
        viewBox={`0 0 ${width} ${svgHeight}`}
        role="img"
        aria-label={`${metric === 'revenue' ? 'Revenue' : 'Profit and loss'} trend line chart`}
        className="block h-auto w-full max-w-full select-none overflow-visible"
      >
        <defs>
          <linearGradient id={`${gradientId}-pos`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={lineColor} stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id={`${gradientId}-neg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff7a5c" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ff7a5c" stopOpacity="0.28" />
          </linearGradient>
          <pattern
            id={missingPatternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="rgba(242,234,216,0.28)"
              strokeWidth="2"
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
                stroke={
                  isZero
                    ? 'rgba(242,234,216,0.4)'
                    : 'rgba(242,234,216,0.12)'
                }
                strokeWidth={isZero ? 1.2 : 1}
                strokeDasharray={isZero ? undefined : '2 5'}
              />
              {!hideCrampedLabel && (
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="font-mono text-[10px] tabular-nums"
                  fill={isZero ? '#f2ead8' : 'rgba(242,234,216,0.58)'}
                >
                  {formatAxisTick(tick)}
                </text>
              )}
            </g>
          );
        })}

        {activeIdx !== null && (
          <line
            x1={xOf(activeIdx)}
            y1={padTop}
            x2={xOf(activeIdx)}
            y2={svgHeight - padBottom}
            className="chart-crosshair"
          />
        )}

        {positiveArea && (
          <path
            d={positiveArea}
            fill={`url(#${gradientId}-pos)`}
            className="chart-area"
          />
        )}
        {metric === 'profit' && negativeArea && (
          <path
            d={negativeArea}
            fill={`url(#${gradientId}-neg)`}
            className="chart-area"
          />
        )}

        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={lineColor}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            className="chart-line"
            style={{
              filter: `drop-shadow(0 6px 14px ${
                metric === 'revenue'
                  ? 'rgba(185,131,230,0.35)'
                  : 'rgba(196,181,253,0.35)'
              })`,
            }}
          />
        )}

        {years.map((fy, idx) => {
          const slotLeft = padLeft + slotW * idx;
          const centerX = xOf(idx);
          const isActive = activeIdx === idx;
          const isAnomaly = anomalousYears.has(fy.financialYear);
          const point = pointByIndex.get(idx) ?? null;
          const reference = referenceScaleMap.get(fy.financialYear);
          const refValue = reference
            ? metric === 'revenue'
              ? reference.revenueLakhs
              : reference.profitLakhs
            : null;
          const showXLabel =
            idx % labelStep === 0 || idx === years.length - 1 || isActive;

          return (
            <g
              key={fy.financialYear}
              className="cursor-pointer"
              onMouseEnter={() => onActiveIdx(idx)}
              onClick={() => onActiveIdx(idx)}
            >
              {fy.status === 'missing' && (
                <>
                  <rect
                    x={slotLeft + Math.min(4, slotW * 0.14)}
                    y={padTop}
                    width={Math.max(8, slotW - Math.min(8, slotW * 0.28))}
                    height={plotH}
                    rx={4}
                    fill={`url(#${missingPatternId})`}
                    stroke="rgba(242,234,216,0.35)"
                    strokeDasharray="4 3"
                    className="void-shimmer"
                  />
                  <text
                    x={centerX}
                    y={padTop + 14}
                    textAnchor="middle"
                    className="font-mono text-[8.5px] uppercase tracking-[0.14em]"
                    fill="rgba(242,234,216,0.72)"
                  >
                    No filing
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
                      stroke="#ffb38a"
                      strokeWidth={1.6}
                      strokeDasharray="4 3"
                    />
                    <circle
                      cx={centerX}
                      cy={yOf(refValue)}
                      r={4.5}
                      fill="#ff9d7a"
                      stroke="#170a2b"
                      strokeWidth={1.5}
                    />
                  </>
                )}

              {point && (
                <>
                  {isAnomaly && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={8}
                      fill="none"
                      stroke="#ff5c39"
                      strokeWidth={2}
                      className="anomaly-ring"
                    />
                  )}
                  {point.value < 0 && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isActive ? 10 : 7}
                      fill="none"
                      className="loss-ring"
                    />
                  )}
                  {isActive && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={10}
                      fill="none"
                      className="chart-dot-glow"
                    />
                  )}
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isActive ? 6.5 : 4.2}
                    fill={
                      isAnomaly
                        ? '#b42318'
                        : '#170a2b'
                    }
                    stroke={
                      isAnomaly
                        ? '#ffb38a'
                        : metric === 'profit' && point.value < 0
                          ? '#ff7a5c'
                          : lineColor
                    }
                    strokeWidth={2.5}
                  />
                </>
              )}

              {showXLabel && (
                <text
                  x={centerX}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  className="font-mono text-[9.5px] tabular-nums"
                  fill={
                    isActive
                      ? '#fff'
                      : fy.status === 'missing'
                        ? '#ffb38a'
                        : isAnomaly
                          ? '#ff9d7a'
                          : 'rgba(242,234,216,0.58)'
                  }
                  fontWeight={isActive || isAnomaly ? 600 : 400}
                >
                  {slotW < 44 ? shortFyLabel(fy.financialYear) : fy.financialYear}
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
  );
}

export function FinancialCharts({
  result,
  unit,
  onUnitChange,
  showReferenceScale,
  onToggleReferenceScale,
  onJumpToFinding,
  selectedYear,
  onSelectYear,
}: FinancialChartsProps) {
  const [mode, setMode] = useState<ChartMode>('revenue_profit');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const years = result.financialYears;
  const anomalousYears = findAnomalousYears(result);
  const referenceScaleMap = getUnverifiedScaleReference(result);
  const hasReferenceScale = referenceScaleMap.size > 0;

  if (years.length === 0) return null;

  const selectedIdx = selectedYear
    ? years.findIndex((fy) => fy.financialYear === selectedYear)
    : -1;
  const fallbackIdx = years.length - 1;
  const activeIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : selectedIdx >= 0
        ? selectedIdx
        : fallbackIdx;

  const activeFy = years[activeIdx] ?? null;
  const activeRef = activeFy
    ? referenceScaleMap.get(activeFy.financialYear)
    : undefined;
  const activeIsAnomaly = activeFy
    ? anomalousYears.has(activeFy.financialYear)
    : false;

  const handleSelectIdx = (idx: number | null) => {
    setHoveredIdx(idx);
    if (idx !== null && onSelectYear && years[idx]) {
      onSelectYear(years[idx]!.financialYear);
    }
  };

  return (
    <section id="financials" className="proto-dark proto-section">
      <div className="proto-wrap">
        <ChapterHeader
          number="01"
          kicker="Financial Trajectory"
          title={
            mode === 'revenue_profit' ? (
              <>
                Revenue &amp; <em>profit</em>
              </>
            ) : (
              <>
                Net profit &amp; <em>loss</em>
              </>
            )
          }
          description={`All reported currencies normalized to ${
            unit === 'crores' ? '₹ crores' : '₹ lakhs'
          }. Hover any point or pick a year below to inspect original units and linked audit findings.`}
          dark
        />

        {/* Controls */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Chart metric view"
            className="chart-seg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'revenue_profit'}
              onClick={() => setMode('revenue_profit')}
            >
              Revenue &amp; Profit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'profit_margin'}
              onClick={() => setMode('profit_margin')}
            >
              Profit / Loss
            </button>
          </div>

          <div role="group" aria-label="Display unit" className="chart-seg">
            <button
              type="button"
              aria-pressed={unit === 'lakhs'}
              onClick={() => onUnitChange('lakhs')}
            >
              ₹ Lakhs
            </button>
            <button
              type="button"
              aria-pressed={unit === 'crores'}
              onClick={() => onUnitChange('crores')}
            >
              ₹ Crores
            </button>
          </div>

          {hasReferenceScale && (
            <button
              type="button"
              onClick={onToggleReferenceScale}
              aria-pressed={showReferenceScale}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold uppercase tracking-[0.06em] transition-all ${
                showReferenceScale
                  ? 'border-[#ffb38a] bg-[#ffb38a] text-deep'
                  : 'border-white/25 bg-transparent text-canvas/85 hover:border-lilac hover:text-white'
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

        {showReferenceScale && hasReferenceScale && (
          <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-[#ffb38a]/40 bg-white/5 px-4 py-3 text-xs leading-relaxed text-[#ffd7c2]">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb38a]"
              aria-hidden="true"
            />
            <p>
              <strong>Unverified reference overlay active:</strong> Dashed amber
              markers illustrate what the flagged figure would be if reported in
              crores (×100). Underlying processed data remains unchanged as
              reported.
            </p>
          </div>
        )}

        {/* Stage: charts + hairline readout */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div className="min-w-0 space-y-4">
            <div
              className={`grid grid-cols-1 gap-4 ${
                mode === 'revenue_profit' ? 'xl:grid-cols-2' : ''
              }`}
            >
              {mode === 'revenue_profit' && (
                <TrendChart
                  key={`rev-${mode}-${unit}`}
                  metric="revenue"
                  years={years}
                  unit={unit}
                  activeIdx={activeIdx}
                  onActiveIdx={handleSelectIdx}
                  anomalousYears={anomalousYears}
                  referenceScaleMap={referenceScaleMap}
                  showReferenceScale={showReferenceScale}
                />
              )}
              <TrendChart
                key={`prof-${mode}-${unit}`}
                metric="profit"
                years={years}
                unit={unit}
                activeIdx={activeIdx}
                onActiveIdx={handleSelectIdx}
                anomalousYears={anomalousYears}
                referenceScaleMap={referenceScaleMap}
                showReferenceScale={showReferenceScale}
              />
            </div>

            {/* Year selector bar */}
            <div className="chart-yearbar" aria-label="Select financial year">
              {years.slice(0, 12).map((fy, idx) => {
                const isMissing = fy.status === 'missing';
                const isAnom = anomalousYears.has(fy.financialYear);
                return (
                  <button
                    key={fy.financialYear}
                    type="button"
                    aria-pressed={activeIdx === idx}
                    onClick={() => handleSelectIdx(idx)}
                    className={`${isMissing ? 'is-missing ' : ''}${
                      isAnom ? 'is-anom' : ''
                    }`.trim()}
                  >
                    {shortFyLabel(fy.financialYear)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Readout panel */}
          <div
            aria-live="polite"
            className="flex flex-col justify-center border-t border-white/20 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
          >
            {activeFy && (
              <>
                <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-lilac">
                  FY {activeFy.financialYear}
                  {activeFy.status === 'missing' ? ' · Missing' : ''}
                </div>

                {activeFy.status === 'missing' ? (
                  <>
                    <div className="mt-2 font-display text-4xl font-semibold text-[#ffb38a]">
                      No filing
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-canvas/78">
                      No Accounts filing was submitted for this year. Figures
                      are left blank rather than estimated or interpolated.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mt-2 font-display text-4xl font-semibold leading-tight text-white tabular-nums sm:text-5xl">
                      {formatMoney(activeFy.revenueLakhs, unit)}
                    </div>
                    <p className="mt-2 text-xs text-canvas/70">
                      Reported revenue:{' '}
                      {formatOriginalFigure(
                        activeFy.originalRevenue,
                        activeFy.originalUnit,
                      )}
                      {activeFy.isRevised ? ' · Revised filing' : ''}
                      {activeIsAnomaly ? ' · Unverified outlier' : ''}
                    </p>

                    <div className="mt-5 divide-y divide-white/15 border-t border-b border-white/15 font-mono text-xs tabular-nums">
                      <div className="flex justify-between gap-4 py-2.5">
                        <span className="text-[10px] uppercase tracking-[0.12em] text-canvas/60">
                          Profit / Loss
                        </span>
                        <b
                          className={
                            activeFy.profitLakhs !== null &&
                            activeFy.profitLakhs < 0
                              ? 'text-[#ff9d7a]'
                              : 'text-[#c4b5fd]'
                          }
                        >
                          {formatMoney(activeFy.profitLakhs, unit)}
                        </b>
                      </div>
                      <div className="flex justify-between gap-4 py-2.5">
                        <span className="text-[10px] uppercase tracking-[0.12em] text-canvas/60">
                          Net Margin
                        </span>
                        <b>{formatPct(activeFy.profitMarginPct)}</b>
                      </div>
                      <div className="flex justify-between gap-4 py-2.5">
                        <span className="text-[10px] uppercase tracking-[0.12em] text-canvas/60">
                          Filing ID
                        </span>
                        <b>{activeFy.activeFilingId ?? '—'}</b>
                      </div>
                      {activeRef && showReferenceScale && (
                        <div className="flex justify-between gap-4 py-2.5">
                          <span className="text-[10px] uppercase tracking-[0.12em] text-[#ffb38a]">
                            ×100 ref (unver.)
                          </span>
                          <b className="text-[#ffb38a]">
                            {formatMoney(activeRef.revenueLakhs, unit)}
                          </b>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {activeFy.findingIds.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {activeFy.findingIds.map((fid) => (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => onJumpToFinding(fid)}
                        className="min-h-[44px] rounded-full border border-lilac/50 px-4 font-mono text-[11px] font-semibold text-lilac transition-colors hover:bg-orchid hover:border-orchid hover:text-white"
                      >
                        Jump to {fid} →
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
