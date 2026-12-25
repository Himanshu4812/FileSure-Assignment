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
import { ChapterHeader } from './RedesignPrimitives.tsx';

interface FinancialTableProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onJumpToFinding: (findingId: string) => void;
  selectedYear?: string | null;
  onSelectYear?: (fy: string) => void;
}

const INITIAL_PAGE_SIZE = 15;

export function FinancialTable({
  result,
  unit,
  onJumpToFinding,
  selectedYear,
  onSelectYear,
}: FinancialTableProps) {
  const [expandedFy, setExpandedFy] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const years = result.financialYears;
  if (years.length === 0) return null;

  const anomalousYears = findAnomalousYears(result);
  const visibleYears = showAll ? years : years.slice(0, INITIAL_PAGE_SIZE);
  const hasMore = years.length > INITIAL_PAGE_SIZE && !showAll;

  return (
    <section id="years" className="proto-section bg-canvas">
      <div className="proto-wrap">
        <ChapterHeader
          number="04"
          kicker="Year-by-Year Ledger"
          title={
            <>
              Every <em>financial year</em>
            </>
          }
          description={`Normalized figures in ${
            unit === 'crores' ? '₹ crores' : '₹ lakhs'
          } alongside untouched original values. Click any reported row to load that year into the Trajectory chart.`}
        />

        {/* Desktop editorial ledger table */}
        <div className="hidden border-t-[2.5px] border-ink md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="sticky top-[62px] z-10 border-b border-line bg-canvas/92 backdrop-blur-md font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                <th className="py-3.5 pr-3">FY</th>
                <th className="px-3 py-3.5">Filing</th>
                <th className="px-3 py-3.5 text-right">Original</th>
                <th className="px-3 py-3.5 text-right">Revenue</th>
                <th className="px-3 py-3.5 text-right">Profit / Loss</th>
                <th className="px-3 py-3.5 text-right">Margin</th>
                <th className="px-3 py-3.5 text-right">YoY Rev</th>
                <th className="px-3 py-3.5">Annual Return</th>
                <th className="py-3.5 pl-3 text-right">Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {visibleYears.map((fy, idx) => {
                const isMissing = fy.status === 'missing';
                const isAnomaly = anomalousYears.has(fy.financialYear);
                const isExpanded = expandedFy === fy.financialYear;
                const isSelected = selectedYear === fy.financialYear;
                const prevYear = idx > 0 ? visibleYears[idx - 1] : null;
                const hasSuperseded = fy.supersededFilings.length > 0;

                if (isMissing) {
                  return (
                    <tr key={fy.financialYear} className="missing-hatch">
                      <td className="py-5 pr-3 font-mono text-sm font-semibold text-ink whitespace-nowrap">
                        {fy.financialYear}
                      </td>
                      <td
                        colSpan={6}
                        className="px-3 py-5 font-display text-lg italic text-ink-muted"
                      >
                        <span className="inline-flex items-center gap-2">
                          <FileWarning
                            className="h-4 w-4 text-alert"
                            aria-hidden="true"
                          />
                          No Accounts filing — gap left blank rather than
                          estimated
                        </span>
                      </td>
                      <td className="px-3 py-5 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        {fy.hasAnnualReturn
                          ? `${fy.annualReturnFilingId} (${fy.shareholders ?? '?'} sh)`
                          : 'Absent'}
                      </td>
                      <td className="py-5 pl-3 text-right whitespace-nowrap">
                        {fy.findingIds.map((fid) => (
                          <button
                            key={fid}
                            type="button"
                            onClick={() => onJumpToFinding(fid)}
                            className="ml-1 rounded-full border border-alert/40 bg-alert/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-alert hover:bg-alert hover:text-white"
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
                      onClick={() => onSelectYear?.(fy.financialYear)}
                      className={`yrow-ledger cursor-pointer${
                        isSelected ? ' is-selected' : ''
                      }${isAnomaly ? ' is-anom' : ''}`}
                    >
                      <td className="fy-cell py-5 pr-3 font-mono text-sm font-semibold text-ink whitespace-nowrap">
                        {fy.financialYear}
                      </td>
                      <td className="px-3 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <span className="font-semibold text-ink">
                            {fy.activeFilingId}
                          </span>
                          {fy.isRevised && (
                            <span className="rounded-full border border-plum/35 bg-plum/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-plum">
                              Revised
                            </span>
                          )}
                          {hasSuperseded && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedFy(
                                  isExpanded ? null : fy.financialYear,
                                );
                              }}
                              className="inline-flex min-h-[44px] items-center gap-0.5 rounded-full border border-line bg-paper px-2 text-[10px] font-semibold text-ink hover:border-orchid hover:text-orchid"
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
                          <div className="mt-0.5 text-[10.5px] text-ink-subtle">
                            {formatDisplayDate(fy.filed.iso)}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-5 text-right font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        <div>
                          {formatOriginalFigure(
                            fy.originalRevenue,
                            fy.originalUnit,
                          )}
                        </div>
                        <div className="text-ink-subtle">
                          {formatOriginalFigure(
                            fy.originalProfit,
                            fy.originalUnit,
                          )}
                        </div>
                      </td>
                      <td
                        className={`px-3 py-5 text-right font-display text-2xl font-medium whitespace-nowrap ${
                          isAnomaly ? 'text-alert' : 'text-ink'
                        }`}
                      >
                        {formatMoney(fy.revenueLakhs, unit)}
                      </td>
                      <td
                        className={`px-3 py-5 text-right font-display text-xl font-medium whitespace-nowrap ${
                          fy.profitLakhs !== null && fy.profitLakhs < 0
                            ? 'text-alert'
                            : 'text-plum'
                        }`}
                      >
                        {formatMoney(fy.profitLakhs, unit)}
                      </td>
                      <td className="px-3 py-5 text-right font-mono text-xs text-ink-muted whitespace-nowrap">
                        {formatPct(fy.profitMarginPct)}
                      </td>
                      <td className="px-3 py-5 text-right font-mono text-xs whitespace-nowrap">
                        {prevYear?.status === 'missing' ? (
                          <span className="text-amber-warm">— (gap)</span>
                        ) : fy.yoyRevenueChangePct !== null ? (
                          <span
                            className={
                              prevYear &&
                              anomalousYears.has(prevYear.financialYear)
                                ? 'font-semibold text-amber-warm'
                                : fy.yoyRevenueChangePct >= 0
                                  ? 'font-semibold text-plum'
                                  : 'font-semibold text-alert'
                            }
                          >
                            {formatPct(fy.yoyRevenueChangePct, {
                              showSign: true,
                            })}
                          </span>
                        ) : (
                          <span className="text-ink-subtle">—</span>
                        )}
                      </td>
                      <td className="px-3 py-5 font-mono text-[11px] whitespace-nowrap">
                        {fy.hasAnnualReturn ? (
                          <span className="rounded-full bg-mint px-2.5 py-0.5 font-semibold text-deep">
                            {fy.annualReturnFilingId} · {fy.shareholders ?? '?'}{' '}
                            sh
                          </span>
                        ) : (
                          <span className="text-ink-subtle">Absent</span>
                        )}
                      </td>
                      <td className="py-5 pl-3 text-right whitespace-nowrap">
                        <div className="flex flex-wrap justify-end gap-1">
                          {fy.findingIds
                            .filter((id) => {
                              const finding = result.findings.find(
                                (f) => f.id === id,
                              );
                              return finding && finding.severity !== 'info';
                            })
                            .map((fid) => {
                              const finding = result.findings.find(
                                (f) => f.id === fid,
                              );
                              const isCrit = finding?.severity === 'critical';
                              return (
                                <button
                                  key={fid}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onJumpToFinding(fid);
                                  }}
                                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                                    isCrit
                                      ? 'border-alert/40 bg-alert/12 text-alert hover:bg-alert hover:text-white'
                                      : 'border-lilac/60 bg-lilac/20 text-[#6d28a8] hover:bg-orchid hover:text-white'
                                  }`}
                                >
                                  {fid}
                                </button>
                              );
                            })}
                          {fy.findingIds.every((id) => {
                            const finding = result.findings.find(
                              (f) => f.id === id,
                            );
                            return !finding || finding.severity === 'info';
                          }) && <span className="text-ink-subtle">—</span>}
                        </div>
                      </td>
                    </tr>

                    {isExpanded && hasSuperseded && (
                      <tr className="bg-paper-mid">
                        <td colSpan={9} className="px-6 py-4">
                          <div className="space-y-2 text-xs">
                            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-orchid">
                              Revision audit trail · FY {fy.financialYear}
                            </p>
                            {fy.supersededFilings.map((old) => (
                              <div
                                key={`${old.id}-${old.rawIndex}`}
                                className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-line bg-paper px-4 py-2.5 text-ink-muted tabular-nums"
                              >
                                <span className="font-mono font-semibold text-ink-subtle line-through">
                                  {old.id}
                                </span>
                                <span className="rounded-full bg-paper-high px-2 py-0.5 font-mono text-[10px] uppercase">
                                  Superseded
                                </span>
                                <span>
                                  Filed{' '}
                                  {formatDisplayDate(
                                    old.filed.iso ?? old.filed.original,
                                  )}
                                </span>
                                <span>
                                  Rev:{' '}
                                  <strong className="font-mono">
                                    {formatMoney(old.revenueLakhs, unit)}
                                  </strong>{' '}
                                  →{' '}
                                  <strong className="font-mono text-deep">
                                    {formatMoney(fy.revenueLakhs, unit)}
                                  </strong>
                                </span>
                                <span>
                                  Profit:{' '}
                                  <strong className="font-mono">
                                    {formatMoney(old.profitLakhs, unit)}
                                  </strong>{' '}
                                  →{' '}
                                  <strong className="font-mono text-deep">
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
        <div className="divide-y divide-line border-t-[2.5px] border-b border-ink md:hidden">
          {visibleYears.map((fy, idx) => {
            const isMissing = fy.status === 'missing';
            const isAnomaly = anomalousYears.has(fy.financialYear);
            const prevYear = idx > 0 ? visibleYears[idx - 1] : null;
            const isExpanded = expandedFy === fy.financialYear;

            if (isMissing) {
              return (
                <div key={fy.financialYear} className="missing-hatch py-5 px-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      FY {fy.financialYear}
                    </span>
                    <span className="rounded-full bg-alert/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-alert">
                      Missing
                    </span>
                  </div>
                  <p className="mt-1.5 font-display italic text-ink-muted">
                    No Accounts filing — left blank rather than invented.
                  </p>
                </div>
              );
            }

            return (
              <div
                key={fy.financialYear}
                onClick={() => onSelectYear?.(fy.financialYear)}
                className={`py-4 px-2 ${isAnomaly ? 'bg-alert/5' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-sm font-semibold tabular-nums">
                        FY {fy.financialYear}
                      </span>
                      <span className="font-mono text-[10.5px] text-ink-muted">
                        {fy.activeFilingId}
                      </span>
                      {fy.isRevised && (
                        <span className="rounded-full bg-plum/12 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-plum">
                          Revised
                        </span>
                      )}
                      {isAnomaly && (
                        <span className="rounded-full bg-alert/15 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-alert">
                          Outlier
                        </span>
                      )}
                    </div>
                  </div>
                  {fy.supersededFilings.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedFy(isExpanded ? null : fy.financialYear);
                      }}
                      className="min-h-[44px] rounded-full border border-line px-3 font-mono text-[10px] font-semibold"
                    >
                      {isExpanded ? 'Hide' : 'Compare'}
                    </button>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 tabular-nums">
                  <div>
                    <span className="block font-mono text-[9.5px] uppercase text-ink-subtle">
                      Revenue
                    </span>
                    <span className="font-display text-lg font-medium">
                      {formatMoney(fy.revenueLakhs, unit)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9.5px] uppercase text-ink-subtle">
                      Profit
                    </span>
                    <span
                      className={`font-display text-lg font-medium ${
                        fy.profitLakhs !== null && fy.profitLakhs < 0
                          ? 'text-alert'
                          : 'text-plum'
                      }`}
                    >
                      {formatMoney(fy.profitLakhs, unit)}
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-[9.5px] uppercase text-ink-subtle">
                      YoY / Margin
                    </span>
                    <span className="font-mono text-xs font-medium">
                      {prevYear?.status === 'missing'
                        ? '— (gap)'
                        : fy.yoyRevenueChangePct !== null
                          ? formatPct(fy.yoyRevenueChangePct, { showSign: true })
                          : formatPct(fy.profitMarginPct)}
                    </span>
                  </div>
                </div>

                {isExpanded && fy.supersededFilings.length > 0 && (
                  <div className="mt-3 rounded-xl border border-line bg-paper-mid p-3 text-xs tabular-nums">
                    {fy.supersededFilings.map((old) => (
                      <div key={old.id}>
                        Prev{' '}
                        <span className="font-mono font-semibold">
                          {old.id}
                        </span>
                        : {formatMoney(old.revenueLakhs, unit)} rev /{' '}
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
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="min-h-[44px] rounded-full border-[1.5px] border-ink bg-transparent px-7 text-xs font-bold uppercase tracking-[0.06em] text-ink transition-all hover:bg-ink hover:text-canvas"
            >
              Show all {years.length} financial years
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
