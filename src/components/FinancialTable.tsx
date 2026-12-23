import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp, FileWarning, History } from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  findAnomalousYears,
  formatDisplayDate,
  formatMoney,
  formatOriginalFigure,
  formatPct,
  type DisplayUnit,
} from '../utils/storyFormat.js';

interface FinancialTableProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onJumpToFinding: (findingId: string) => void;
}

const INITIAL_PAGE_SIZE = 15;

export function FinancialTable({
  result,
  unit,
  onJumpToFinding,
}: FinancialTableProps) {
  const [expandedFy, setExpandedFy] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const years = result.financialYears;
  if (years.length === 0) return null;

  const anomalousYears = findAnomalousYears(result);
  const visibleYears = showAll ? years : years.slice(0, INITIAL_PAGE_SIZE);
  const hasMore = years.length > INITIAL_PAGE_SIZE && !showAll;

  return (
    <section className="rounded-3xl border border-brand-100/80 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100/70 px-5 py-4 sm:px-6">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            Financial Summary
          </div>
          <h2 className="mt-1 font-display text-base font-bold tracking-tight text-brand-950 sm:text-lg">
            Year-by-year financial summary
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Normalized figures in{' '}
            <span className="font-semibold text-brand-800">
              {unit === 'crores' ? '₹ crores' : '₹ lakhs'}
            </span>{' '}
            alongside original reported values and units.
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-100 tabular-nums">
          {years.length} financial year{years.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-brand-100 bg-brand-50/50 text-[11px] font-semibold uppercase tracking-wide text-brand-800/80">
              <th className="py-3 pl-6 pr-3">FY</th>
              <th className="px-3 py-3">Filing</th>
              <th className="px-3 py-3 text-right">Original (Rev / Profit)</th>
              <th className="px-3 py-3 text-right">Revenue</th>
              <th className="px-3 py-3 text-right">Profit / Loss</th>
              <th className="px-3 py-3 text-right">Margin</th>
              <th className="px-3 py-3 text-right">YoY Rev</th>
              <th className="px-3 py-3">Annual Return</th>
              <th className="py-3 pl-3 pr-6 text-right">Flags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-50">
            {visibleYears.map((fy, idx) => {
              const isMissing = fy.status === 'missing';
              const isAnomaly = anomalousYears.has(fy.financialYear);
              const isExpanded = expandedFy === fy.financialYear;
              const prevYear = idx > 0 ? visibleYears[idx - 1] : null;
              const hasSuperseded = fy.supersededFilings.length > 0;

              if (isMissing) {
                return (
                  <tr key={fy.financialYear} className="missing-hatch bg-amber-50/40">
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-amber-900 tabular-nums whitespace-nowrap">
                      {fy.financialYear}
                    </td>
                    <td colSpan={6} className="px-3 py-3.5 text-amber-800">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <FileWarning className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Missing Accounts filing — no figures invented or interpolated
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-amber-700/80 whitespace-nowrap">
                      {fy.hasAnnualReturn
                        ? `${fy.annualReturnFilingId} (${fy.shareholders ?? '?'} sh)`
                        : 'Absent'}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      {fy.findingIds.map((fid) => (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => onJumpToFinding(fid)}
                          className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900 hover:bg-amber-200"
                        >
                          {fid}
                        </button>
                      ))}
                    </td>
                  </tr>
                );
              }

              return (
                <Fragment key={fy.financialYear}>
                  <tr
                    className={`transition-colors hover:bg-brand-50/40 ${
                      isAnomaly ? 'bg-red-50/40 hover:bg-red-50/70' : ''
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-3 font-semibold text-brand-950 tabular-nums whitespace-nowrap">
                      {fy.financialYear}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-medium text-brand-900">
                          {fy.activeFilingId}
                        </span>
                        {fy.isRevised && (
                          <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                            Revised
                          </span>
                        )}
                        {hasSuperseded && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedFy(isExpanded ? null : fy.financialYear)
                            }
                            className="inline-flex items-center gap-0.5 rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700 hover:bg-brand-100"
                            title="Compare with superseded filing"
                          >
                            <History className="h-3 w-3" aria-hidden="true" />
                            {isExpanded ? (
                              <ChevronUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                      {fy.filed?.iso && (
                        <div className="mt-0.5 text-[10px] text-slate-400 tabular-nums">
                          {formatDisplayDate(fy.filed.iso)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                      <div>{formatOriginalFigure(fy.originalRevenue, fy.originalUnit)}</div>
                      <div className="text-slate-400">
                        {formatOriginalFigure(fy.originalProfit, fy.originalUnit)}
                      </div>
                    </td>
                    <td
                      className={`px-3 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                        isAnomaly ? 'text-red-800' : 'text-brand-950'
                      }`}
                    >
                      {formatMoney(fy.revenueLakhs, unit)}
                    </td>
                    <td
                      className={`px-3 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                        fy.profitLakhs !== null && fy.profitLakhs < 0
                          ? 'text-red-700'
                          : 'text-brand-700'
                      }`}
                    >
                      {formatMoney(fy.profitLakhs, unit)}
                    </td>
                    <td className="px-3 py-3.5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                      {formatPct(fy.profitMarginPct)}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums whitespace-nowrap">
                      {prevYear?.status === 'missing' ? (
                        <span
                          className="text-amber-700"
                          title="Prior financial year is missing; YoY left blank"
                        >
                          — (gap)
                        </span>
                      ) : fy.yoyRevenueChangePct !== null ? (
                        <span
                          className={
                            prevYear && anomalousYears.has(prevYear.financialYear)
                              ? 'text-amber-700 font-medium'
                              : fy.yoyRevenueChangePct >= 0
                                ? 'text-brand-700 font-medium'
                                : 'text-red-700 font-medium'
                          }
                        >
                          {formatPct(fy.yoyRevenueChangePct, { showSign: true })}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {fy.hasAnnualReturn ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-800 ring-1 ring-brand-100 tabular-nums">
                          {fy.annualReturnFilingId} · {fy.shareholders ?? '?'} sh
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Absent</span>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="flex flex-wrap justify-end gap-1">
                        {fy.findingIds
                          .filter((id) => {
                            const finding = result.findings.find((f) => f.id === id);
                            return finding && finding.severity !== 'info';
                          })
                          .map((fid) => {
                            const finding = result.findings.find((f) => f.id === fid);
                            const isCrit = finding?.severity === 'critical';
                            return (
                              <button
                                key={fid}
                                type="button"
                                onClick={() => onJumpToFinding(fid)}
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  isCrit
                                    ? 'bg-red-100 text-red-800 hover:bg-red-200'
                                    : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                }`}
                                title={finding?.title}
                              >
                                {fid}
                              </button>
                            );
                          })}
                        {fy.findingIds.every((id) => {
                          const finding = result.findings.find((f) => f.id === id);
                          return !finding || finding.severity === 'info';
                        }) && <span className="text-slate-300">—</span>}
                      </div>
                    </td>
                  </tr>

                  {/* Expandable superseded comparison row */}
                  {isExpanded && hasSuperseded && (
                    <tr className="bg-brand-50/50">
                      <td colSpan={9} className="px-6 py-3">
                        <div className="space-y-1.5 text-xs">
                          <p className="font-semibold text-brand-900">
                            Revision audit trail for FY {fy.financialYear}
                          </p>
                          {fy.supersededFilings.map((old) => (
                            <div
                              key={`${old.id}-${old.rawIndex}`}
                              className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-brand-200/70 bg-white px-3 py-2 text-slate-600 tabular-nums"
                            >
                              <span className="font-mono text-[11px] font-medium text-slate-500 line-through">
                                {old.id}
                              </span>
                              <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">
                                Superseded
                              </span>
                              <span>
                                Filed {formatDisplayDate(old.filed.iso ?? old.filed.original)}
                              </span>
                              <span>
                                Rev: <strong>{formatMoney(old.revenueLakhs, unit)}</strong>{' '}
                                →{' '}
                                <strong className="text-brand-800">
                                  {formatMoney(fy.revenueLakhs, unit)}
                                </strong>
                              </span>
                              <span>
                                Profit: <strong>{formatMoney(old.profitLakhs, unit)}</strong>{' '}
                                →{' '}
                                <strong className="text-brand-800">
                                  {formatMoney(fy.profitLakhs, unit)}
                                </strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="divide-y divide-brand-50 md:hidden">
        {visibleYears.map((fy, idx) => {
          const isMissing = fy.status === 'missing';
          const isAnomaly = anomalousYears.has(fy.financialYear);
          const prevYear = idx > 0 ? visibleYears[idx - 1] : null;
          const isExpanded = expandedFy === fy.financialYear;

          if (isMissing) {
            return (
              <div key={fy.financialYear} className="missing-hatch bg-amber-50/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-amber-900 tabular-nums">
                    FY {fy.financialYear}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    Missing filing
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-amber-800">
                  No Accounts filing found. Left blank rather than invented.
                </p>
              </div>
            );
          }

          return (
            <div
              key={fy.financialYear}
              className={`p-4 ${isAnomaly ? 'bg-red-50/40' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-brand-950 tabular-nums">
                      FY {fy.financialYear}
                    </span>
                    <span className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-brand-800 ring-1 ring-brand-100">
                      {fy.activeFilingId}
                    </span>
                    {fy.isRevised && (
                      <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-800">
                        Revised
                      </span>
                    )}
                    {isAnomaly && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                        Outlier
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Filed {formatDisplayDate(fy.filed?.iso ?? fy.filed?.original)} ·{' '}
                    {fy.hasAnnualReturn
                      ? `AR: ${fy.annualReturnFilingId} (${fy.shareholders} sh)`
                      : 'AR absent'}
                  </p>
                </div>
                {fy.supersededFilings.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandedFy(isExpanded ? null : fy.financialYear)}
                    className="rounded-lg bg-brand-50 px-2 py-1 text-[10px] font-medium text-brand-700 ring-1 ring-brand-100"
                  >
                    {isExpanded ? 'Hide prev' : 'Compare'}
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <span className="block text-[10px] text-slate-400">Revenue</span>
                  <span className="font-semibold text-brand-950">
                    {formatMoney(fy.revenueLakhs, unit)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Profit</span>
                  <span
                    className={`font-semibold ${
                      fy.profitLakhs !== null && fy.profitLakhs < 0
                        ? 'text-red-700'
                        : 'text-brand-700'
                    }`}
                  >
                    {formatMoney(fy.profitLakhs, unit)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">YoY / Margin</span>
                  <span className="font-medium text-slate-700">
                    {prevYear?.status === 'missing'
                      ? '— (gap)'
                      : fy.yoyRevenueChangePct !== null
                        ? formatPct(fy.yoyRevenueChangePct, { showSign: true })
                        : formatPct(fy.profitMarginPct)}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-[10px] text-slate-400 tabular-nums">
                Original: {formatOriginalFigure(fy.originalRevenue, fy.originalUnit)} rev /{' '}
                {formatOriginalFigure(fy.originalProfit, fy.originalUnit)} profit
              </p>

              {isExpanded && fy.supersededFilings.length > 0 && (
                <div className="mt-2.5 space-y-1 rounded-lg border border-brand-200 bg-brand-50/50 p-2.5 text-[11px] text-slate-700 tabular-nums">
                  {fy.supersededFilings.map((old) => (
                    <div key={old.id}>
                      Prev <span className="font-mono">{old.id}</span>:{' '}
                      {formatMoney(old.revenueLakhs, unit)} rev /{' '}
                      {formatMoney(old.profitLakhs, unit)} profit
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {hasMore && (
        <div className="border-t border-brand-100/70 px-5 py-3 text-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            Show all {years.length} financial years
          </button>
        </div>
      )}
    </section>
  );
}
