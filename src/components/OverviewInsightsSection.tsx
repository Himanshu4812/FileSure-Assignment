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
import { SectionEyebrow } from './MotionPrimitives.tsx';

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
  brand: 'bg-brand-900',
  positive: 'bg-emerald-700',
  warning: 'bg-amber-warm',
  critical: 'bg-red-700',
  neutral: 'bg-ink-subtle',
};

const ROW_ICON_STYLES: Record<InsightTone, string> = {
  brand: 'bg-mint text-brand-900',
  warning: 'bg-[#ffdbca] text-[#663500]',
  critical: 'bg-[#ffdad6] text-[#93000b]',
};

const ROW_VALUE_STYLES: Record<InsightTone, string> = {
  brand: 'text-ink',
  warning: 'text-amber-warm',
  critical: 'text-red-700',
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
      className="grid grid-cols-1 gap-5 lg:grid-cols-2"
    >
      {/* Milestones from the filings */}
      <article className="flex min-w-0 flex-col justify-between gap-6 rounded-md border border-line bg-paper p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-line-soft pb-4">
            <div className="min-w-0">
              <SectionEyebrow
                index="02"
                label="Company Timeline"
                icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-ink">
                Milestones from the filings
              </h2>
            </div>
            <span className="shrink-0 rounded-sm border border-line bg-paper-mid px-2.5 py-1 font-mono text-[11px] font-medium text-ink tabular-nums">
              {highlights.length} milestone{highlights.length === 1 ? '' : 's'}
            </span>
          </div>

          {highlights.length === 0 ? (
            <p className="mt-5 text-xs text-ink-muted">
              No milestone events could be derived from the current filings.
            </p>
          ) : (
            <ol className="mt-5 space-y-4">
              {highlights.map((item, idx) => {
                const isLast = idx === highlights.length - 1;
                return (
                  <li
                    key={item.key}
                    className="grid grid-cols-12 items-start gap-2 sm:gap-3"
                  >
                    <span className="col-span-3 pt-0.5 font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                      {item.yearLabel}
                    </span>
                    <div
                      className={`col-span-9 border-l border-line pl-4 ${
                        isLast ? '' : 'pb-1'
                      }`}
                    >
                      <p className="flex items-center gap-2 text-[13.5px] font-bold leading-snug text-ink">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${TIMELINE_DOT_STYLES[item.tone]}`}
                          aria-hidden="true"
                        />
                        <span>{item.title}</span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <a
          href="#timeline"
          className="inline-flex items-center gap-1 border-t border-line-soft pt-4 text-xs font-bold text-brand-900 transition-colors hover:text-brand-600 hover:underline"
        >
          <span>Explore the full filing-by-filing timeline</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </article>

      {/* What the audit found */}
      <article className="flex min-w-0 flex-col justify-between gap-6 rounded-md border border-line bg-paper p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-line-soft pb-4">
            <div className="min-w-0">
              <SectionEyebrow
                index="03"
                label="Data Quality & Filing Insights"
                icon={<ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />}
              />
              <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-ink">
                What the audit found
              </h2>
            </div>
            <span className="shrink-0 rounded-sm border border-line bg-paper-mid px-2.5 py-1 font-mono text-[11px] font-medium text-ink tabular-nums">
              {findingCounts.total} finding{findingCounts.total === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-2">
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
                  className="group flex w-full items-center justify-between gap-3 rounded-md border border-line-soft bg-paper-low px-3.5 py-3 text-left transition-colors duration-150 hover:border-line hover:bg-paper-mid focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm ${ROW_ICON_STYLES[row.tone]}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold leading-snug text-ink">
                        {row.label}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-ink-muted">
                        {row.detail}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 font-mono text-sm font-semibold tabular-nums">
                    <span className={ROW_VALUE_STYLES[row.tone]}>
                      {row.value}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-900"
                      aria-hidden="true"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <a
          href="#quality"
          className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-brand-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 focus-visible:ring-offset-2"
        >
          <span>View the full data-quality audit</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </article>
    </section>
  );
}
