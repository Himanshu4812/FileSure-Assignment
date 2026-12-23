import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BarChart3, Eye, EyeOff, TrendingUp } from 'lucide-react';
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

interface FinancialChartsProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onUnitChange: (unit: DisplayUnit) => void;
  showReferenceScale: boolean;
  onToggleReferenceScale: () => void;
  onJumpToFinding: (findingId: string) => void;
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

function niceAxisRange(values: number[]): { min: number; max: number; ticks: number[] } {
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
  // "2016-17" -> "'16-17" on tight widths
  return fy.length === 7 ? `'${fy.slice(2)}` : fy;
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(760);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 0) {
        setContainerWidth(Math.floor(width));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const years = result.financialYears;
  const anomalousYears = findAnomalousYears(result);
  const referenceScaleMap = getUnverifiedScaleReference(result);
  const hasReferenceScale = referenceScaleMap.size > 0;

  if (years.length === 0) {
    return null;
  }

  // Layout dimensions tailored dynamically for narrow phone widths vs desktop
  const isCompact = containerWidth < 520;
  const minChartWidth = Math.max(containerWidth, years.length * (isCompact ? 56 : 70) + 72);
  const svgHeight = isCompact ? 270 : 310;
  const padTop = 26;
  const padRight = 20;
  const padBottom = 46;
  const padLeft = isCompact ? 54 : 68;
  const plotW = minChartWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const slotW = plotW / years.length;

  // Values fed into axis scaling
  const metricValues: number[] = [];
  for (const fy of years) {
    if (fy.status !== 'reported') continue;
    if (mode === 'revenue_profit') {
      if (fy.revenueLakhs !== null) metricValues.push(fy.revenueLakhs);
      if (fy.profitLakhs !== null) metricValues.push(fy.profitLakhs);
      if (showReferenceScale) {
        const ref = referenceScaleMap.get(fy.financialYear);
        if (ref) {
          metricValues.push(ref.revenueLakhs);
          if (ref.profitLakhs !== null) metricValues.push(ref.profitLakhs);
        }
      }
    } else {
      if (fy.profitLakhs !== null) metricValues.push(fy.profitLakhs);
      if (showReferenceScale) {
        const ref = referenceScaleMap.get(fy.financialYear);
        if (ref?.profitLakhs !== null && ref?.profitLakhs !== undefined) {
          metricValues.push(ref.profitLakhs);
        }
      }
    }
  }

  const { min, max, ticks } = niceAxisRange(metricValues);
  const range = max - min || 1;
  const yOf = (val: number) => padTop + ((max - val) / range) * plotH;
  const zeroY = yOf(0);

  const activeFy: FinancialYearSummary | null =
    hoveredIdx !== null ? (years[hoveredIdx] ?? null) : null;
  const activeRef = activeFy ? referenceScaleMap.get(activeFy.financialYear) : undefined;
  const activeIsAnomaly = activeFy ? anomalousYears.has(activeFy.financialYear) : false;

  const formatTick = (val: number): string => {
    if (val === 0) return '0';
    const converted = unit === 'crores' ? val / 100 : val;
    const suffix = unit === 'crores' ? 'Cr' : 'L';
    const abs = Math.abs(converted);
    const str =
      abs >= 100
        ? converted.toFixed(0)
        : abs >= 10
          ? converted.toFixed(abs % 1 === 0 ? 0 : 1)
          : converted.toFixed(abs % 1 === 0 ? 0 : 2);
    return `₹${str}${suffix}`;
  };

  return (
    <section
      id="financials"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Financial Trajectory</span>
          </div>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            {mode === 'revenue_profit'
              ? 'Revenue & profit by financial year'
              : 'Net profit & loss by financial year'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            All reported currencies normalized to{' '}
            <span className="font-medium text-slate-700">
              {unit === 'crores' ? '₹ crores' : '₹ lakhs'}
            </span>
            . Tap or hover any year to inspect original reported units.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric mode toggle */}
          <div
            role="tablist"
            aria-label="Chart metric view"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'revenue_profit'}
              onClick={() => setMode('revenue_profit')}
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                mode === 'revenue_profit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Revenue &amp; Profit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'profit_margin'}
              onClick={() => setMode('profit_margin')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition-colors ${
                mode === 'profit_margin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              Profit / Loss
            </button>
          </div>

          {/* Display unit toggle */}
          <div
            role="group"
            aria-label="Display unit"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium"
          >
            <button
              type="button"
              onClick={() => onUnitChange('lakhs')}
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                unit === 'lakhs'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ₹ Lakhs
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('crores')}
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                unit === 'crores'
                  ? 'bg-white text-blue-800 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ₹ Crores
            </button>
          </div>

          {/* Optional unverified reference scale toggle */}
          {hasReferenceScale && (
            <button
              type="button"
              onClick={onToggleReferenceScale}
              aria-pressed={showReferenceScale}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                showReferenceScale
                  ? 'border-amber-400 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50/50'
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

      {/* Warning banner when unverified overlay is active */}
      {showReferenceScale && hasReferenceScale && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="leading-relaxed">
            <span className="font-semibold">
              Unverified reference overlay active:
            </span>{' '}
            The dashed outline shows what the flagged filing would look like if
            its numeric figure were in crores (×100). This is strictly a visual
            sanity check — underlying processed data and totals remain{' '}
            <span className="font-semibold">unchanged as reported</span>.
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
        {mode === 'revenue_profit' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-blue-700" aria-hidden="true" />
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

      {/* Responsive SVG Chart Container */}
      <div
        ref={containerRef}
        className="mt-3 overflow-x-auto rounded-xl border border-slate-100 bg-slate-50/40 px-1 py-2"
      >
        <svg
          width={minChartWidth}
          height={svgHeight}
          viewBox={`0 0 ${minChartWidth} ${svgHeight}`}
          role="img"
          aria-label={
            mode === 'revenue_profit'
              ? 'Bar chart of normalized annual revenue and profit'
              : 'Bar chart of normalized annual net profit and loss'
          }
          className="block select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <pattern
              id="missingHatchPattern"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeOpacity="0.28"
              />
            </pattern>
          </defs>

          {/* Horizontal gridlines & Y ticks */}
          {ticks.map((tick, i) => {
            const y = yOf(tick);
            const isZero = Math.abs(tick) < 1e-6;
            const hideCrampedLabel = !isZero && min < 0 && max > 0 && Math.abs(y - zeroY) < 12;
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={minChartWidth - padRight}
                  y2={y}
                  stroke={isZero ? '#64748b' : '#e2e8f0'}
                  strokeWidth={isZero ? 1.2 : 1}
                  strokeDasharray={isZero ? undefined : '3 3'}
                />
                {!hideCrampedLabel && (
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className={`text-[10px] tabular-nums ${
                      isZero ? 'fill-slate-700 font-semibold' : 'fill-slate-500'
                    }`}
                  >
                    {formatTick(tick)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Year slots */}
          {years.map((fy, idx) => {
            const slotX = padLeft + idx * slotW;
            const centerX = slotX + slotW / 2;
            const isHovered = hoveredIdx === idx;
            const isAnomaly = anomalousYears.has(fy.financialYear);
            const ref = referenceScaleMap.get(fy.financialYear);

            // Hover column highlight
            const hoverRect = (
              <rect
                x={slotX + 2}
                y={padTop - 8}
                width={Math.max(4, slotW - 4)}
                height={plotH + 14}
                rx={8}
                fill={isHovered ? 'rgba(29, 78, 216, 0.06)' : 'transparent'}
              />
            );

            if (fy.status === 'missing') {
              return (
                <g
                  key={fy.financialYear}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(isHovered ? null : idx)}
                >
                  {hoverRect}
                  <rect
                    x={slotX + 6}
                    y={padTop}
                    width={Math.max(16, slotW - 12)}
                    height={plotH}
                    rx={6}
                    fill="url(#missingHatchPattern)"
                    stroke="#f59e0b"
                    strokeOpacity="0.65"
                    strokeDasharray="4 3"
                  />
                  <text
                    x={centerX}
                    y={padTop + plotH / 2 - 4}
                    textAnchor="middle"
                    className="fill-amber-800 text-[9.5px] font-semibold"
                  >
                    MISSING
                  </text>
                  <text
                    x={centerX}
                    y={padTop + plotH / 2 + 10}
                    textAnchor="middle"
                    className="fill-amber-700 text-[8.5px]"
                  >
                    No filing
                  </text>
                  <text
                    x={centerX}
                    y={svgHeight - 16}
                    textAnchor="middle"
                    className="fill-amber-800 text-[10.5px] font-semibold tabular-nums"
                  >
                    {isCompact ? shortFyLabel(fy.financialYear) : fy.financialYear}
                  </text>
                </g>
              );
            }

            const barGroupWidth = Math.min(44, slotW * 0.68);
            const revBarW = mode === 'revenue_profit' ? barGroupWidth * 0.56 : 0;
            const profitBarW =
              mode === 'revenue_profit' ? barGroupWidth * 0.36 : Math.min(34, slotW * 0.48);
            const gap = mode === 'revenue_profit' ? Math.max(2, barGroupWidth * 0.08) : 0;
            const groupStart = centerX - (revBarW + gap + profitBarW) / 2;

            const revVal = fy.revenueLakhs ?? 0;
            const revTop = Math.min(yOf(revVal), zeroY);
            const revH = Math.max(revVal !== 0 ? 2 : 0, Math.abs(zeroY - yOf(revVal)));

            const profVal = fy.profitLakhs ?? 0;
            const profTop = Math.min(yOf(profVal), zeroY);
            const profH = Math.max(profVal !== 0 ? 2 : 0, Math.abs(zeroY - yOf(profVal)));
            const isLoss = profVal < 0;

            return (
              <g
                key={fy.financialYear}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(isHovered ? null : idx)}
              >
                {hoverRect}

                {/* Optional unverified ×100 reference overlay */}
                {showReferenceScale && ref && (
                  <>
                    {mode === 'revenue_profit' && (
                      <rect
                        x={groupStart}
                        y={Math.min(yOf(ref.revenueLakhs), zeroY)}
                        width={revBarW}
                        height={Math.abs(zeroY - yOf(ref.revenueLakhs))}
                        rx={3}
                        fill="rgba(245, 158, 11, 0.14)"
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                    )}
                    {ref.profitLakhs !== null && (
                      <rect
                        x={groupStart + revBarW + gap}
                        y={Math.min(yOf(ref.profitLakhs), zeroY)}
                        width={profitBarW}
                        height={Math.abs(zeroY - yOf(ref.profitLakhs))}
                        rx={3}
                        fill="rgba(245, 158, 11, 0.14)"
                        stroke="#d97706"
                        strokeWidth={1.4}
                        strokeDasharray="4 3"
                      />
                    )}
                  </>
                )}

                {/* Revenue bar */}
                {mode === 'revenue_profit' && fy.revenueLakhs !== null && (
                  <rect
                    x={groupStart}
                    y={revTop}
                    width={revBarW}
                    height={revH}
                    rx={3}
                    fill={isAnomaly ? '#b91c1c' : isHovered ? '#1e3a8a' : '#1d4ed8'}
                    fillOpacity={isAnomaly ? 0.85 : 0.92}
                  />
                )}

                {/* Profit/Loss bar */}
                {fy.profitLakhs !== null && (
                  <rect
                    x={groupStart + revBarW + gap}
                    y={profTop}
                    width={profitBarW}
                    height={profH}
                    rx={3}
                    fill={
                      isLoss
                        ? isHovered
                          ? '#991b1b'
                          : '#dc2626'
                        : isAnomaly
                          ? '#b45309'
                          : isHovered
                            ? '#065f46'
                            : '#059669'
                    }
                  />
                )}

                {/* Subtle marker above flagged anomaly bar */}
                {isAnomaly && (
                  <g>
                    <circle
                      cx={centerX}
                      cy={Math.max(
                        padTop - 4,
                        (mode === 'revenue_profit' ? Math.min(revTop, profTop) : profTop) - 10,
                      )}
                      r={6.5}
                      fill="#fef2f2"
                      stroke="#b91c1c"
                      strokeWidth={1.4}
                    />
                    <text
                      x={centerX}
                      y={
                        Math.max(
                          padTop - 4,
                          (mode === 'revenue_profit' ? Math.min(revTop, profTop) : profTop) - 10,
                        ) + 3.5
                      }
                      textAnchor="middle"
                      className="fill-red-700 text-[9px] font-bold"
                    >
                      !
                    </text>
                  </g>
                )}

                {/* Value label for Profit/Loss mode when space permits */}
                {mode === 'profit_margin' && fy.profitLakhs !== null && years.length <= 14 && (
                  <text
                    x={centerX}
                    y={isLoss ? profTop + profH + 12 : profTop - (isAnomaly ? 22 : 5)}
                    textAnchor="middle"
                    className={`text-[9.5px] font-medium tabular-nums ${
                      isLoss ? 'fill-red-700' : 'fill-slate-600'
                    }`}
                  >
                    {formatMoney(fy.profitLakhs, unit, { compact: true })}
                  </text>
                )}

                {/* Revised badge dot */}
                {fy.isRevised && (
                  <text
                    x={centerX}
                    y={svgHeight - 4}
                    textAnchor="middle"
                    className="fill-blue-700 text-[8.5px] font-semibold"
                  >
                    REV
                  </text>
                )}

                {/* X-axis FY label */}
                <text
                  x={centerX}
                  y={svgHeight - 16}
                  textAnchor="middle"
                  className={`text-[10.5px] tabular-nums ${
                    isHovered
                      ? 'fill-blue-800 font-bold'
                      : isAnomaly
                        ? 'fill-red-700 font-semibold'
                        : 'fill-slate-600 font-medium'
                  }`}
                >
                  {isCompact ? shortFyLabel(fy.financialYear) : fy.financialYear}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live interactive detail strip (replaces finicky floating mouse tooltips on mobile!) */}
      <div
        aria-live="polite"
        className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs"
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
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-slate-900">
                    FY {activeFy.financialYear}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700 ring-1 ring-slate-200">
                    {activeFy.activeFilingId}
                  </span>
                  {activeFy.isRevised && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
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
                  <strong className="text-slate-900">
                    {formatMoney(activeFy.revenueLakhs, unit)}
                  </strong>{' '}
                  <span className="text-slate-400">
                    (reported {formatOriginalFigure(activeFy.originalRevenue, activeFy.originalUnit)})
                  </span>
                  {' · '}Profit:{' '}
                  <strong
                    className={
                      activeFy.profitLakhs !== null && activeFy.profitLakhs < 0
                        ? 'text-red-700'
                        : 'text-emerald-700'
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
                      className="rounded-md bg-white px-2 py-1 font-mono text-[10px] font-semibold text-blue-800 ring-1 ring-slate-200 hover:bg-blue-50"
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
              Hover or tap any year bar to see its original reported unit,
              normalized value, margin, and linked data-quality findings.
            </span>
            {result.summary.bestRevenueYear && (
              <span className="tabular-nums text-[11px]">
                Peak reported rev:{' '}
                <strong className="text-slate-700">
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
