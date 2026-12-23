import {
  AlertTriangle,
  ArrowDownRight,
  Building2,
  Calendar,
  FileCheck2,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  buildExecutiveNarrative,
  findAnomalousYears,
  formatDisplayDate,
  formatMoney,
  formatPct,
  type DisplayUnit,
} from '../utils/storyFormat.js';

interface HeroSummaryProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onJumpToFinding: (findingId: string) => void;
}

export function HeroSummary({
  result,
  unit,
  onJumpToFinding,
}: HeroSummaryProps) {
  const { summary } = result;
  const narrative = buildExecutiveNarrative(result, unit);
  const latest = summary.latestReportedYear;
  const anomalousYears = findAnomalousYears(result);
  const criticalFindings = result.findings.filter(
    (f) => f.severity === 'critical',
  );

  // Check if latest YoY compares against an anomalous prior year
  const latestIdx = latest
    ? result.financialYears.findIndex(
        (fy) => fy.financialYear === latest.financialYear,
      )
    : -1;
  const prevFy = latestIdx > 0 ? result.financialYears[latestIdx - 1] : null;
  const yoyBaseFlagged = Boolean(prevFy && anomalousYears.has(prevFy.financialYear));

  return (
    <section id="story" className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 lg:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-800">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            Company Story
          </span>
          {summary.incorporationDate && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-600 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Inc. {formatDisplayDate(summary.incorporationDate)}
            </span>
          )}
          {summary.firstFinancialYear && summary.lastFinancialYear && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-600 tabular-nums">
              FY {summary.firstFinancialYear} – {summary.lastFinancialYear}
            </span>
          )}
          {summary.sourceNote && (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
              Synthetic sample data
            </span>
          )}
        </div>

        <h1 className="mt-4 max-w-4xl text-2xl font-extrabold tracking-tight text-slate-900 break-words sm:text-3xl lg:text-[2.15rem] lg:leading-[1.15]">
          {summary.companyName}
        </h1>

        <div className="mt-4 max-w-3xl space-y-2 text-[15px] leading-relaxed text-slate-600 sm:text-base">
          {narrative.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </div>

        {/* 4 Headline KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span className="truncate">Latest Revenue</span>
              <TrendingUp className="h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
              {latest ? formatMoney(latest.revenueLakhs, unit) : '—'}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-slate-500 tabular-nums">
              {latest ? (
                <>
                  FY {latest.financialYear}
                  {yoyBaseFlagged ? (
                    <span className="ml-1 font-medium text-amber-700">
                      · YoY base flagged
                    </span>
                  ) : latest.yoyRevenueChangePct !== null ? (
                    <span
                      className={`ml-1 font-medium ${
                        latest.yoyRevenueChangePct >= 0
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      · {formatPct(latest.yoyRevenueChangePct, { showSign: true })} YoY
                    </span>
                  ) : null}
                </>
              ) : (
                'No Accounts filed'
              )}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span className="truncate">Latest Profit</span>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  latest && latest.profitLakhs !== null && latest.profitLakhs < 0
                    ? 'bg-red-500'
                    : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
            </div>
            <p
              className={`mt-2 font-display text-lg font-bold tracking-tight tabular-nums sm:text-2xl ${
                latest && latest.profitLakhs !== null && latest.profitLakhs < 0
                  ? 'text-red-700'
                  : 'text-slate-900'
              }`}
            >
              {latest ? formatMoney(latest.profitLakhs, unit) : '—'}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-slate-500 tabular-nums">
              {latest && latest.profitMarginPct !== null
                ? `${formatPct(latest.profitMarginPct)} net margin`
                : 'No margin computed'}
              {summary.lossYears.length > 0 && (
                <span className="text-slate-400">
                  {' '}
                  · {summary.lossYears.length} loss yr
                  {summary.lossYears.length === 1 ? '' : 's'}
                </span>
              )}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span className="truncate">Filing Coverage</span>
              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
            </div>
            <p className="mt-2 font-display text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
              {summary.expectedFinancialYearCount > 0
                ? `${summary.reportedFinancialYearCount} / ${summary.expectedFinancialYearCount} FYs`
                : `${summary.totalUniqueRecords} rows`}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-slate-500 tabular-nums">
              {summary.missingFinancialYearCount > 0
                ? `${summary.missingFinancialYearCount} missing FY`
                : 'No FY gaps'}
              {summary.missingAnnualReturnYears.length > 0 &&
                ` · ${summary.missingAnnualReturnYears.length} AR absent`}
            </p>
          </div>

          <a
            href="#quality"
            className="group rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition-colors hover:border-blue-300 hover:bg-blue-50/40 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 group-hover:text-blue-800">
              <span className="truncate">Data Quality Audit</span>
              <ShieldAlert
                className={`h-3.5 w-3.5 shrink-0 ${
                  summary.findingCounts.critical > 0
                    ? 'text-red-600'
                    : summary.findingCounts.warning > 0
                      ? 'text-amber-600'
                      : 'text-emerald-600'
                }`}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-display text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
              {summary.findingCounts.total}{' '}
              <span className="text-sm font-semibold text-slate-500 sm:text-base">
                {summary.findingCounts.total === 1 ? 'finding' : 'findings'}
              </span>
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] leading-snug tabular-nums">
              {summary.findingCounts.critical > 0 && (
                <span className="font-semibold text-red-700">
                  {summary.findingCounts.critical} critical
                </span>
              )}
              {summary.findingCounts.warning > 0 && (
                <span className="font-medium text-amber-700">
                  {summary.findingCounts.warning} warning
                </span>
              )}
              {summary.findingCounts.info > 0 && (
                <span className="text-slate-500">
                  {summary.findingCounts.info} info
                </span>
              )}
              {summary.findingCounts.total === 0 && (
                <span className="font-medium text-emerald-700">All clean</span>
              )}
            </p>
          </a>
        </div>
      </div>

      {/* Critical Alert Banner */}
      {criticalFindings.length > 0 && (
        <div
          role="region"
          aria-label="Critical data findings requiring review"
          className="rounded-xl border border-red-200 bg-red-50/70 p-4 sm:px-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
                {criticalFindings.length} critical item
                {criticalFindings.length === 1 ? '' : 's'} need manual
                verification
              </p>
              <ul className="mt-2 space-y-1.5">
                {criticalFindings.map((finding) => (
                  <li key={finding.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToFinding(finding.id)}
                      className="group inline-flex max-w-full items-center gap-1.5 text-left text-xs font-medium text-red-900 hover:underline sm:text-[13px]"
                    >
                      <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-800">
                        {finding.id}
                      </span>
                      <span className="truncate">{finding.title}</span>
                      <ArrowDownRight
                        className="h-3.5 w-3.5 shrink-0 text-red-600 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
