import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type {
  DataQualityFinding,
  FindingSeverity,
  ProcessedFilingsResult,
} from '../lib/index.js';
import { getCategoryLabel } from '../utils/storyFormat.js';

export type QualityFilterMode = 'all' | FindingSeverity | 'manual_review';

interface DataQualitySectionProps {
  result: ProcessedFilingsResult;
  highlightedFindingId: string | null;
  filter: QualityFilterMode;
  onFilterChange: (filter: QualityFilterMode) => void;
}

const SEVERITY_STYLES: Record<
  FindingSeverity,
  {
    card: string;
    badge: string;
    icon: typeof AlertOctagon;
    iconClass: string;
    label: string;
  }
> = {
  critical: {
    card: 'border-red-200 bg-white',
    badge: 'bg-red-100 text-red-800',
    icon: AlertOctagon,
    iconClass: 'text-red-600',
    label: 'Critical',
  },
  warning: {
    card: 'border-amber-200 bg-white',
    badge: 'bg-amber-100 text-amber-900',
    icon: AlertTriangle,
    iconClass: 'text-amber-600',
    label: 'Warning',
  },
  info: {
    card: 'border-brand-100 bg-white',
    badge: 'bg-brand-50 text-brand-800',
    icon: Info,
    iconClass: 'text-brand-600',
    label: 'Info',
  },
};

function renderEvidenceValue(val: string | number | boolean | null | string[]): string {
  if (val === null) return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (Array.isArray(val)) return val.join(', ');
  return String(val);
}

function formatEvidenceKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .replace('Iso', 'ISO')
    .replace('Inr', 'INR');
}

function FindingCard({
  finding,
  isHighlighted,
}: {
  finding: DataQualityFinding;
  isHighlighted: boolean;
}) {
  const style = SEVERITY_STYLES[finding.severity];
  const Icon = style.icon;
  const evidenceEntries = finding.evidence
    ? Object.entries(finding.evidence).filter(([, v]) => v !== null && v !== '')
    : [];

  return (
    <article
      id={`finding-${finding.id}`}
      className={`rounded-3xl border p-4 shadow-xs transition-shadow sm:p-5 ${style.card} ${
        isHighlighted ? 'highlight-flash ring-2 ring-brand-600' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon
            className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] font-semibold text-slate-500">
                {finding.id}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}
              >
                {style.label}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                {getCategoryLabel(finding.category)}
              </span>
              {finding.requiresManualReview && (
                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                  <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
                  Manual review
                </span>
              )}
            </div>
            <h3 className="mt-1.5 font-display text-sm font-bold leading-snug text-brand-950 sm:text-[15px]">
              {finding.title}
            </h3>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
        {finding.explanation}
      </p>

      {/* Handling Decision */}
      <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
        <span className="font-semibold text-brand-900">How we handled it: </span>
        {finding.handlingDecision}
      </div>

      {/* Affected IDs & Years */}
      {(finding.affectedFilingIds.length > 0 ||
        finding.affectedYears.length > 0 ||
        evidenceEntries.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          {finding.affectedFilingIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-slate-400">Filings:</span>
              {finding.affectedFilingIds.map((id) => (
                <span
                  key={id}
                  className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700"
                >
                  {id}
                </span>
              ))}
            </div>
          )}
          {finding.affectedYears.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-slate-400">FY:</span>
              {finding.affectedYears.map((yr) => (
                <span
                  key={yr}
                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 tabular-nums"
                >
                  {yr}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {evidenceEntries.length > 0 && (
        <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-xl bg-brand-50/40 px-3 py-2 text-[11px] sm:grid-cols-2 lg:grid-cols-3">
          {evidenceEntries.map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="text-[10px] font-medium text-slate-400">
                {formatEvidenceKey(key)}
              </dt>
              <dd className="truncate font-mono text-[11px] text-slate-700 tabular-nums" title={renderEvidenceValue(value)}>
                {renderEvidenceValue(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

export function DataQualitySection({
  result,
  highlightedFindingId,
  filter,
  onFilterChange,
}: DataQualitySectionProps) {
  const { findingCounts } = result.summary;
  const manualReviewCount = result.findings.filter(
    (f) => f.requiresManualReview,
  ).length;

  const filtered = result.findings.filter((f) => {
    if (filter === 'all') return true;
    if (filter === 'manual_review') return f.requiresManualReview;
    return f.severity === filter;
  });

  const filters: Array<{ id: QualityFilterMode; label: string; count: number }> = [
    { id: 'all', label: 'All', count: findingCounts.total },
    { id: 'critical', label: 'Critical', count: findingCounts.critical },
    { id: 'warning', label: 'Warning', count: findingCounts.warning },
    { id: 'info', label: 'Info', count: findingCounts.info },
    { id: 'manual_review', label: 'Manual review', count: manualReviewCount },
  ];

  return (
    <section id="quality" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Data Quality &amp; Audit Log</span>
          </div>
          <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
            Problems found in the data — and how we handled them
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
            Raw filings are preserved verbatim. Suspected issues are flagged
            transparently rather than silently rewritten.
          </p>
        </div>

        {/* Filter pills */}
        <div
          role="tablist"
          aria-label="Filter data quality findings"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {filters.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  active
                    ? 'border-brand-800 bg-brand-800 text-white'
                    : 'border-brand-100 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50/60'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-brand-100 bg-white p-6 text-center text-sm text-slate-500 shadow-xs">
          <CheckCircle2
            className="mx-auto mb-2 h-5 w-5 text-brand-600"
            aria-hidden="true"
          />
          {result.findings.length === 0
            ? 'No data-quality problems were detected in this dataset.'
            : 'No findings match the selected filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map((finding) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              isHighlighted={highlightedFindingId === finding.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}
