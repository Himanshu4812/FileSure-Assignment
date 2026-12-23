import {
  ArrowRight,
  CalendarRange,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  FileWarning,
  History,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  buildTimelineHighlights,
  type TimelineMarkerTone,
} from '../utils/storyFormat.js';

interface OverviewInsightsSectionProps {
  result: ProcessedFilingsResult;
  onJumpToFinding: (findingId: string) => void;
}

type InsightTone = 'brand' | 'warning' | 'critical';

interface QualityInsightRow {
  key: string;
  icon: typeof CalendarRange;
  label: string;
  value: string;
  detail: string;
  tone: InsightTone;
  findingId: string | null;
}

const TIMELINE_DOT_STYLES: Record<TimelineMarkerTone, string> = {
  brand: 'bg-brand-700',
  positive: 'bg-emerald-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-600',
  neutral: 'bg-slate-400',
};

const ROW_ICON_STYLES: Record<InsightTone, string> = {
  brand: 'bg-brand-50 text-brand-700',
  warning: 'bg-amber-50 text-amber-700',
  critical: 'bg-red-50 text-red-700',
};

function formatYearList(years: string[]): string {
  if (years.length === 0) return '';
  if (years.length <= 2) return years.join(', ');
  return `${years.slice(0, 2).join(', ')} +${years.length - 2} more`;
}

export function OverviewInsightsSection({
  result,
  onJumpToFinding,
}: OverviewInsightsSectionProps) {
  const { summary } = result;
  const highlights = buildTimelineHighlights(result);

  const missingYearFinding =
    result.findings.find((f) => f.category === 'missing_year') ?? null;
  const missingAnnualFinding =
    result.findings.find((f) => f.category === 'missing_annual_return') ?? null;
  const duplicateFinding =
    result.findings.find((f) => f.category === 'duplicate') ?? null;
  const revisedFinding =
    result.findings.find((f) => f.category === 'revised_filing') ?? null;
  const manualReviewCount = result.findings.filter(
    (f) => f.requiresManualReview,
  ).length;
  const manualReviewFinding =
    result.findings.find((f) => f.requiresManualReview) ?? null;
  const topFinding =
    result.findings.find((f) => f.severity === 'critical') ??
    result.findings.find((f) => f.severity === 'warning') ??
    result.findings.find((f) => f.severity === 'info') ??
    null;

  const { findingCounts } = summary;
  const severityDetail =
    findingCounts.total === 0
      ? 'No issues flagged in this dataset'
      : [
          findingCounts.critical > 0
            ? `${findingCounts.critical} critical`
            : null,
          findingCounts.warning > 0
            ? `${findingCounts.warning} warning`
            : null,
          findingCounts.info > 0 ? `${findingCounts.info} info` : null,
        ]
          .filter(Boolean)
          .join(' · ');

  const qualityRows: QualityInsightRow[] = [
    {
      key: 'coverage',
      icon: CalendarRange,
      label: 'Financial years reported',
      value: `${summary.reportedFinancialYearCount} / ${summary.expectedFinancialYearCount}`,
      detail:
        summary.missingFinancialYears.length > 0
          ? `Missing: FY ${formatYearList(summary.missingFinancialYears)}`
          : 'No financial-year gaps in the series',
      tone: summary.missingFinancialYears.length > 0 ? 'warning' : 'brand',
      findingId: missingYearFinding?.id ?? null,
    },
    {
      key: 'findings',
      icon: ShieldAlert,
      label: 'Data-quality findings',
      value: `${findingCounts.total}`,
      detail: severityDetail,
      tone:
        findingCounts.critical > 0
          ? 'critical'
          : findingCounts.warning > 0
            ? 'warning'
            : 'brand',
      findingId: topFinding?.id ?? null,
    },
    {
      key: 'duplicates',
      icon: Copy,
      label: 'Duplicate records',
      value: `${summary.duplicateRecordCount}`,
      detail:
        summary.duplicateRecordCount > 0
          ? 'Exact duplicates folded into the canonical record'
          : 'No duplicate records detected',
      tone: summary.duplicateRecordCount > 0 ? 'warning' : 'brand',
      findingId: duplicateFinding?.id ?? null,
    },
    {
      key: 'superseded',
      icon: History,
      label: 'Superseded filings',
      value: `${summary.supersededRecordCount}`,
      detail:
        summary.supersededRecordCount > 0
          ? 'Earlier versions retained for comparison'
          : 'No superseded filings on record',
      tone: 'brand',
      findingId: revisedFinding?.id ?? null,
    },
    {
      key: 'manual-review',
      icon: ClipboardCheck,
      label: 'Manual review items',
      value: `${manualReviewCount}`,
      detail:
        manualReviewCount > 0
          ? 'Flagged for human judgement from source JSON'
          : 'Nothing needs manual judgement',
      tone: manualReviewCount > 0 ? 'warning' : 'brand',
      findingId: manualReviewFinding?.id ?? null,
    },
    {
      key: 'annual-returns',
      icon: FileWarning,
      label: 'Missing annual returns',
      value: `${summary.missingAnnualReturnYears.length}`,
      detail:
        summary.missingAnnualReturnYears.length > 0
          ? `Absent for FY ${formatYearList(summary.missingAnnualReturnYears)}`
          : 'Annual returns cover every reported year',
      tone: summary.missingAnnualReturnYears.length > 0 ? 'warning' : 'brand',
      findingId: missingAnnualFinding?.id ?? null,
    },
  ];

  const handleRowClick = (findingId: string | null) => {
    if (findingId) {
      onJumpToFinding(findingId);
      return;
    }
    document
      .getElementById('quality')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      aria-label="Company timeline and data-quality overview"
      className="grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Company Timeline summary */}
      <div className="flex min-w-0 flex-col rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Company Timeline</span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
              Milestones from the filings
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Key board, capital, loan, and reporting moments in chronological
              order.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-semibold text-brand-800 ring-1 ring-brand-100 tabular-nums">
            {highlights.length} milestone{highlights.length === 1 ? '' : 's'}
          </span>
        </div>

        {highlights.length === 0 ? (
          <p className="mt-5 text-xs text-slate-500">
            No milestone events could be derived from the current filings.
          </p>
        ) : (
          <ol className="mt-5">
            {highlights.map((item, idx) => {
              const isLast = idx === highlights.length - 1;
              return (
                <li key={item.key} className="flex gap-3">
                  <div className="w-[58px] shrink-0 pt-0.5">
                    <span className="inline-block rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-brand-800 ring-1 ring-brand-100 tabular-nums">
                      {item.yearLabel}
                    </span>
                  </div>
                  <div className="flex w-3 shrink-0 flex-col items-center pt-1">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white ${TIMELINE_DOT_STYLES[item.tone]}`}
                      aria-hidden="true"
                    />
                    {!isLast && (
                      <span
                        className="mt-0.5 w-px flex-1 bg-brand-100"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className={`min-w-0 ${isLast ? '' : 'pb-4'}`}>
                    <p className="text-xs font-bold leading-snug text-brand-950 sm:text-[13px]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-5 border-t border-brand-50 pt-3.5">
          <a
            href="#timeline"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-900"
          >
            Explore the full filing-by-filing timeline
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Data Quality & Filing Insights summary */}
      <div className="flex min-w-0 flex-col rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Data Quality &amp; Filing Insights</span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
              What the audit found
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              A plain-English summary of coverage and gaps. Select any row to
              jump to the supporting finding.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 text-[10px] font-semibold text-brand-800 ring-1 ring-brand-100 tabular-nums">
            {findingCounts.total} finding{findingCounts.total === 1 ? '' : 's'}
          </span>
        </div>

        <div className="mt-5 flex flex-1 flex-col justify-center gap-2.5">
          {qualityRows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.key}
                type="button"
                onClick={() => handleRowClick(row.findingId)}
                title={
                  row.findingId
                    ? `Jump to finding ${row.findingId}`
                    : `View ${row.label} in the detailed audit`
                }
                className="group flex w-full items-center gap-3 rounded-2xl border border-brand-100/80 bg-brand-50/20 px-3.5 py-3 text-left transition-colors hover:border-brand-200 hover:bg-brand-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ROW_ICON_STYLES[row.tone]}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-brand-950">
                    {row.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">
                    {row.detail}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className="font-display text-base font-extrabold tracking-tight text-brand-950 tabular-nums">
                    {row.value}
                  </span>
                  <ChevronRight
                    className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-brand-700"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-t border-brand-50 pt-3.5">
          <a
            href="#quality"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            View the full data-quality audit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
