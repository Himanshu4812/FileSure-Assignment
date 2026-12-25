import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import type {
  DataQualityFinding,
  FindingSeverity,
  ProcessedFilingsResult,
} from '../lib/index.js';
import { getCategoryLabel } from '../utils/storyFormat.js';
import { ChapterHeader } from './RedesignPrimitives.tsx';

export type QualityFilterMode = 'all' | FindingSeverity | 'manual_review';

interface DataQualitySectionProps {
  result: ProcessedFilingsResult;
  highlightedFindingId: string | null;
  filter: QualityFilterMode;
  onFilterChange: (filter: QualityFilterMode) => void;
}

const SEV_BADGE: Record<FindingSeverity, string> = {
  critical: 'bg-alert text-white',
  warning: 'bg-lilac text-[#24083f]',
  info: 'bg-deep2 text-canvas',
};

function renderEvidenceValue(
  val: string | number | boolean | null | string[],
): string {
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

function FindingRow({
  finding,
  isOpen,
  isHighlighted,
  onToggle,
}: {
  finding: DataQualityFinding;
  isOpen: boolean;
  isHighlighted: boolean;
  onToggle: () => void;
}) {
  const evidenceEntries = finding.evidence
    ? Object.entries(finding.evidence).filter(([, v]) => v !== null && v !== '')
    : [];

  return (
    <article
      id={`finding-${finding.id}`}
      className={`audit-finding sev-${finding.severity}${isOpen ? ' is-open' : ''}${
        isHighlighted ? ' highlight-flash' : ''
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="audit-f-head"
      >
        <div className="audit-f-meta">
          <div className="font-mono text-xs font-semibold tracking-[0.12em]">
            {finding.id}
          </div>
          <span
            className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] ${SEV_BADGE[finding.severity]}`}
          >
            {finding.severity}
          </span>
        </div>

        <div className="min-w-0">
          <h3>{finding.title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
            <span>{getCategoryLabel(finding.category)}</span>
            {finding.requiresManualReview && (
              <span className="inline-flex items-center gap-1 rounded-full border border-alert/35 bg-alert/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-alert">
                <ClipboardCheck className="h-3 w-3" aria-hidden="true" />
                Manual review
              </span>
            )}
          </div>
        </div>

        <div className="audit-fy-tag font-mono text-[11px] tracking-[0.08em] text-ink-muted whitespace-nowrap">
          {finding.affectedYears.length > 0
            ? `FY ${finding.affectedYears.slice(0, 2).join(', ')}${finding.affectedYears.length > 2 ? ' +' : ''}`
            : finding.affectedFilingIds.slice(0, 2).join(', ')}
        </div>

        <span className="audit-plus" aria-hidden="true">
          +
        </span>
      </button>

      <div className="audit-f-body">
        <div className="audit-f-body-inner">
          <div className="grid grid-cols-1 gap-6 px-2 pb-7 pt-1 lg:grid-cols-[1.35fr_1fr] lg:pl-[140px]">
            <div className="space-y-4">
              <p className="text-[14.5px] leading-relaxed text-ink-muted">
                {finding.explanation}
              </p>
              <div className="audit-handled">
                <label className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-lilac">
                  How we handled it
                </label>
                <p className="mt-2 text-sm leading-relaxed text-canvas/92">
                  {finding.handlingDecision}
                </p>
              </div>
            </div>

            <div className="font-mono text-xs">
              {(finding.affectedFilingIds.length > 0 ||
                finding.affectedYears.length > 0) && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {finding.affectedFilingIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[10.5px] font-semibold text-ink"
                    >
                      {id}
                    </span>
                  ))}
                  {finding.affectedYears.map((yr) => (
                    <span
                      key={yr}
                      className="rounded-full border border-line bg-paper-low px-2.5 py-0.5 text-[10.5px] text-ink-muted"
                    >
                      FY {yr}
                    </span>
                  ))}
                </div>
              )}

              {evidenceEntries.length > 0 && (
                <div className="divide-y divide-dashed divide-line border-t border-b border-dashed border-line">
                  {evidenceEntries.map(([key, value]) => (
                    <div
                      key={key}
                      className="audit-evidence-cell flex justify-between gap-4 py-2.5"
                    >
                      <span className="text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                        {formatEvidenceKey(key)}
                      </span>
                      <b className="text-right font-semibold text-ink break-words">
                        {renderEvidenceValue(value)}
                      </b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function DataQualitySection({
  result,
  highlightedFindingId,
  filter,
  onFilterChange,
}: DataQualitySectionProps) {
  const { summary } = result;
  const { findingCounts } = summary;
  const manualReviewCount = result.findings.filter(
    (f) => f.requiresManualReview,
  ).length;

  const [openIds, setOpenIds] = useState<Set<string>>(() => {
    const firstCrit = result.findings.find((f) => f.severity === 'critical');
    return firstCrit ? new Set([firstCrit.id]) : new Set();
  });

  // Automatically expand a finding when jumped to from another section
  useEffect(() => {
    if (!highlightedFindingId) return;
    setOpenIds((prev) => {
      if (prev.has(highlightedFindingId)) return prev;
      const next = new Set(prev);
      next.add(highlightedFindingId);
      return next;
    });
  }, [highlightedFindingId]);

  const toggleOpen = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
    <section id="quality" className="audit-sec proto-section">
      <div className="proto-wrap">
        <ChapterHeader
          number="03"
          kicker="Data-Quality Audit"
          title={
            <>
              What didn&apos;t <em>add up</em>
            </>
          }
          description="Raw filings are preserved verbatim. Suspected problems are documented transparently with evidence and handling decisions rather than silently rewritten."
        />

        {/* 4-up audit stats */}
        <div className="audit-stats">
          <div>
            <label>Total Findings</label>
            <strong className="tabular-nums">{findingCounts.total}</strong>
            <p>
              {findingCounts.critical} critical · {findingCounts.warning} warning ·{' '}
              {findingCounts.info} info
            </p>
          </div>
          <div>
            <label>Duplicates</label>
            <strong className="tabular-nums">
              {summary.duplicateRecordCount}
            </strong>
            <p>Folded into canonical records without deleting source rows</p>
          </div>
          <div>
            <label>Superseded</label>
            <strong className="tabular-nums">
              {summary.supersededRecordCount}
            </strong>
            <p>Earlier revisions kept visible for side-by-side comparison</p>
          </div>
          <div>
            <label>Manual Review</label>
            <strong className="tabular-nums text-alert">
              {manualReviewCount}
            </strong>
            <p>Flagged where source JSON alone cannot prove intent</p>
          </div>
        </div>

        {/* Filter pills */}
        <div
          role="tablist"
          aria-label="Filter data quality findings"
          className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1"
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
                className="audit-filter-btn shrink-0"
              >
                {item.label}
                <span className="ml-2 font-mono opacity-65 tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Findings accordion */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-line bg-paper p-8 text-center text-sm text-ink-muted">
            <CheckCircle2
              className="mx-auto mb-2 h-5 w-5 text-orchid"
              aria-hidden="true"
            />
            {result.findings.length === 0
              ? 'No data-quality problems were detected in this dataset.'
              : 'No findings match the selected filter.'}
          </div>
        ) : (
          <div>
            {filtered.map((finding) => (
              <FindingRow
                key={finding.id}
                finding={finding}
                isOpen={openIds.has(finding.id)}
                isHighlighted={highlightedFindingId === finding.id}
                onToggle={() => toggleOpen(finding.id)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
