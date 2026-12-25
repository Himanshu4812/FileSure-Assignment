import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Eye, Search } from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  describeFiling,
  formatDisplayDate,
  type DisplayUnit,
} from '../utils/storyFormat.js';
import { ChapterHeader } from './RedesignPrimitives.tsx';

type TimelineFilter = 'all' | 'accounts' | 'events' | 'returns';

interface TimelineSectionProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
}

const PAGE_SIZE = 20;

export function TimelineSection({ result, unit }: TimelineSectionProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [showExcluded, setShowExcluded] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openRawIdx, setOpenRawIdx] = useState<number | null>(null);

  const sourceList = showExcluded
    ? [...result.normalizedFilings].sort((a, b) => {
        const at = a.filed.timestampMs;
        const bt = b.filed.timestampMs;
        if (at !== null && bt !== null && at !== bt) return at - bt;
        if (at !== null && bt === null) return -1;
        if (at === null && bt !== null) return 1;
        return a.rawIndex - b.rawIndex;
      })
    : result.timelineFilings;

  const excludedCount =
    result.summary.duplicateRecordCount +
    result.summary.supersededRecordCount +
    result.summary.conflictRecordCount +
    result.summary.invalidRecordCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sourceList.filter((f) => {
      const form = f.form.toLowerCase();
      if (filter === 'accounts' && form !== 'accounts') return false;
      if (filter === 'returns' && form !== 'annual return') return false;
      if (
        filter === 'events' &&
        (form === 'accounts' || form === 'annual return')
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        f.id,
        f.form,
        f.financialYear ?? '',
        f.filed.iso ?? '',
        f.filed.original ?? '',
        f.lender ?? '',
        f.directorName ?? '',
        ...(f.directors ?? []),
        f.note ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sourceList, filter, query]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  return (
    <section id="timeline" className="proto-section bg-canvas">
      <div className="proto-wrap">
        <ChapterHeader
          number="02"
          kicker="Chronological Timeline"
          title={
            <>
              Filing by <em>filing</em>
            </>
          }
          description={`Showing ${filtered.length} ${showExcluded ? 'raw' : 'active'} record${filtered.length === 1 ? '' : 's'} sorted by date. Expand any row to inspect the untouched source JSON.`}
        />

        {/* Controls */}
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: 'All filings' },
                { id: 'accounts', label: 'Accounts' },
                { id: 'events', label: 'Events' },
                { id: 'returns', label: 'Annual returns' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-selected={filter === tab.id}
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="audit-filter-btn shrink-0"
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex items-center">
              <span className="sr-only">Search filings</span>
              <Search
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search ID, form, year…"
                className="min-h-[44px] w-48 rounded-full border border-line bg-paper py-2 pl-9 pr-4 text-xs text-ink placeholder:text-ink-subtle focus:border-orchid focus:outline-none focus:ring-2 focus:ring-orchid/20 sm:w-56"
              />
            </label>

            {excludedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowExcluded((prev) => !prev);
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-pressed={showExcluded}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors ${
                  showExcluded
                    ? 'border-orchid bg-orchid text-white'
                    : 'border-ink bg-transparent text-ink hover:bg-ink/5'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showExcluded
                    ? 'Showing all raw'
                    : `Show excluded (${excludedCount})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Milestones list */}
        {visible.length === 0 ? (
          <div className="border-t-2 border-b border-ink py-10 text-center text-sm text-ink-muted">
            No filings match your current search or filter.
          </div>
        ) : (
          <div className="proto-miles">
            {visible.map((filing) => {
              const isExcluded = filing.status !== 'active';
              const isRawOpen = openRawIdx === filing.rawIndex;
              const isHot =
                filing.status === 'conflict' ||
                filing.status === 'invalid' ||
                filing.hasIdConflict ||
                filing.form.toLowerCase() === 'loan repaid';
              const isGood =
                filing.form.toLowerCase() === 'incorporation' ||
                filing.form.toLowerCase() === 'share allotment';
              const dateDiffers =
                filing.filed.original &&
                filing.filed.iso &&
                filing.filed.original !== filing.filed.iso;

              return (
                <article
                  key={filing.rawIndex}
                  className={`proto-mile${isHot ? ' is-hot' : isGood ? ' is-good' : ''}${
                    isExcluded ? ' opacity-80' : ''
                  }`}
                >
                  <div className="mile-when font-mono text-[11.5px] uppercase tracking-[0.12em] text-ink-muted tabular-nums">
                    <div>
                      {formatDisplayDate(filing.filed.iso ?? filing.filed.original)}
                    </div>
                    <div className="mt-1 font-semibold text-ink">
                      {filing.id || `row #${filing.rawIndex + 1}`}
                    </div>
                    {dateDiffers && (
                      <div className="mt-0.5 text-[10px] text-amber-warm">
                        raw: {filing.filed.original}
                      </div>
                    )}
                  </div>

                  <div className="mile-dot" aria-hidden="true" />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4>{filing.form}</h4>
                      {filing.financialYear && (
                        <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted tabular-nums">
                          FY {filing.financialYear}
                        </span>
                      )}
                      {isExcluded && (
                        <span className="rounded-full bg-alert/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-alert">
                          {filing.status}
                        </span>
                      )}
                      {filing.hasIdConflict && filing.status === 'active' && (
                        <span className="rounded-full bg-alert px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-white">
                          ID conflict
                        </span>
                      )}
                    </div>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted">
                      {describeFiling(filing, unit)}
                    </p>

                    {isRawOpen && (
                      <pre className="mt-3 overflow-x-auto rounded-xl bg-deep p-4 font-mono text-[11.5px] leading-relaxed text-[#e6dcf5]">
                        {JSON.stringify(filing.raw, null, 2)}
                      </pre>
                    )}
                  </div>

                  <div className="mile-actions">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenRawIdx(isRawOpen ? null : filing.rawIndex)
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:border-orchid hover:text-orchid"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>JSON</span>
                      {isRawOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {remaining > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 30)}
              className="min-h-[44px] rounded-full border-[1.5px] border-ink bg-transparent px-6 text-xs font-bold uppercase tracking-[0.06em] text-ink transition-all hover:bg-ink hover:text-canvas"
            >
              Show next {Math.min(30, remaining)} of {remaining}
            </button>
            {remaining <= 100 && (
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="min-h-[44px] rounded-full bg-orchid px-6 text-xs font-bold uppercase tracking-[0.06em] text-white transition-all hover:bg-deep"
              >
                Show all ({filtered.length})
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
