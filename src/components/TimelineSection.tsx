import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Eye,
  Search,
} from 'lucide-react';
import type { NormalizedFiling, ProcessedFilingsResult } from '../lib/index.js';
import {
  formatDisplayDate,
  formatMoney,
  formatOriginalFigure,
  type DisplayUnit,
} from '../utils/storyFormat.js';

type TimelineFilter = 'all' | 'accounts' | 'events' | 'returns';

interface TimelineSectionProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
}

const PAGE_SIZE = 20;

const FORM_BADGE_STYLES: Record<string, string> = {
  incorporation: 'bg-blue-50 text-blue-800 border-blue-200',
  accounts: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'annual return': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'share allotment': 'bg-violet-50 text-violet-800 border-violet-200',
  'loan registered': 'bg-amber-50 text-amber-900 border-amber-200',
  'loan repaid': 'bg-red-50 text-red-800 border-red-200',
  'director joined': 'bg-teal-50 text-teal-800 border-teal-200',
  'director left': 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_BADGE_STYLES: Record<string, string> = {
  duplicate: 'bg-amber-100 text-amber-900',
  superseded: 'bg-blue-100 text-blue-800',
  conflict: 'bg-red-100 text-red-800',
  invalid: 'bg-red-200 text-red-900',
};

function describeFiling(filing: NormalizedFiling, unit: DisplayUnit): string {
  const form = filing.form.toLowerCase();
  if (form === 'incorporation') {
    const dirList = filing.directors?.join(', ') || 'directors not listed';
    return `Company incorporated with ${formatMoney(filing.capitalLakhs, unit)} initial capital. Initial directors: ${dirList}.`;
  }
  if (form === 'accounts') {
    const rev = filing.revenue
      ? formatMoney(filing.revenue.valueInLakhs, unit)
      : '—';
    const prof = filing.profit
      ? formatMoney(filing.profit.valueInLakhs, unit)
      : '—';
    const orig = filing.revenue
      ? formatOriginalFigure(filing.revenue.originalValue, filing.revenue.originalUnit)
      : '—';
    return `FY ${filing.financialYear ?? '?'} accounts: ${rev} revenue, ${prof} profit (reported as ${orig}).${filing.note ? ` Note: "${filing.note}".` : ''}`;
  }
  if (form === 'annual return') {
    return `FY ${filing.financialYear ?? '?'} annual return filed${filing.shareholders !== null ? ` reporting ${filing.shareholders} shareholders` : ''}.`;
  }
  if (form === 'share allotment') {
    return `Allotted ${filing.shares !== null ? filing.shares.toLocaleString('en-IN') : '—'} shares, raising ${formatMoney(filing.raisedLakhs, unit)}.`;
  }
  if (form === 'loan registered') {
    return `Registered charge with ${filing.lender ?? 'unknown lender'} for ${formatMoney(filing.loanAmountLakhs, unit)}.`;
  }
  if (form === 'loan repaid') {
    return `Reported repayment to ${filing.lender ?? 'unknown lender'} for ${formatMoney(filing.loanAmountLakhs, unit)}.`;
  }
  if (form === 'director joined') {
    return `${filing.directorName ?? 'Director'} joined the board.`;
  }
  if (form === 'director left') {
    return `${filing.directorName ?? 'Director'} stepped down from the board.`;
  }
  return filing.note ?? `${filing.form} filing recorded.`;
}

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
      if (filter === 'events' && (form === 'accounts' || form === 'annual return')) {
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
    <section
      id="timeline"
      className="rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chronological Timeline</span>
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Filing-by-filing history
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Showing{' '}
              <span className="font-semibold text-slate-700 tabular-nums">
                {filtered.length}
              </span>{' '}
              {showExcluded ? 'raw' : 'active'} record
              {filtered.length === 1 ? '' : 's'} sorted by date.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search input */}
            <label className="relative flex items-center">
              <span className="sr-only">Search filings</span>
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400"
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
                className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-52"
              />
            </label>

            {/* Toggle excluded raw records */}
            {excludedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowExcluded((prev) => !prev);
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-pressed={showExcluded}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  showExcluded
                    ? 'border-blue-300 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {showExcluded ? 'Showing all raw' : `Show excluded (${excludedCount})`}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All filings' },
              { id: 'accounts', label: 'Accounts' },
              { id: 'events', label: 'Corporate events' },
              { id: 'returns', label: 'Annual returns' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline list */}
      <div className="p-5 sm:p-6">
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No filings match your current search or filter.
          </p>
        ) : (
          <ol className="relative space-y-3 border-l border-slate-200 pl-5 sm:pl-6">
            {visible.map((filing) => {
              const formKey = filing.form.toLowerCase();
              const badgeStyle =
                FORM_BADGE_STYLES[formKey] ??
                'bg-slate-100 text-slate-700 border-slate-200';
              const isExcluded = filing.status !== 'active';
              const isRawOpen = openRawIdx === filing.rawIndex;
              const dateDiffers =
                filing.filed.original &&
                filing.filed.iso &&
                filing.filed.original !== filing.filed.iso;

              return (
                <li
                  key={filing.rawIndex}
                  className={`relative rounded-xl border p-3.5 transition-colors sm:p-4 ${
                    isExcluded
                      ? 'border-dashed border-slate-300 bg-slate-50/80'
                      : 'border-slate-200/80 bg-white hover:border-slate-300'
                  }`}
                >
                  {/* Timeline rail node */}
                  <span
                    className={`absolute -left-[25px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white sm:-left-[29px] ${
                      filing.status === 'conflict' || filing.status === 'invalid'
                        ? 'bg-red-500'
                        : filing.status === 'duplicate'
                          ? 'bg-amber-500'
                          : filing.status === 'superseded'
                            ? 'bg-blue-400'
                            : 'bg-blue-700'
                    }`}
                    aria-hidden="true"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 tabular-nums">
                        {formatDisplayDate(filing.filed.iso ?? filing.filed.original)}
                      </span>
                      {dateDiffers && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] text-amber-800">
                          raw: {filing.filed.original}
                        </span>
                      )}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                        {filing.id || `row #${filing.rawIndex + 1}`}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                      >
                        {filing.form}
                      </span>
                      {isExcluded && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            STATUS_BADGE_STYLES[filing.status] ??
                            'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {filing.status}
                        </span>
                      )}
                      {filing.hasIdConflict && filing.status === 'active' && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                          ID conflict
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenRawIdx(isRawOpen ? null : filing.rawIndex)
                      }
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      <Code2 className="h-3 w-3" aria-hidden="true" />
                      <span>Raw JSON</span>
                      {isRawOpen ? (
                        <ChevronUp className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3 w-3" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {describeFiling(filing, unit)}
                  </p>

                  {isRawOpen && (
                    <pre className="mt-2.5 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                      {JSON.stringify(filing.raw, null, 2)}
                    </pre>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {remaining > 0 && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 30)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Show next {Math.min(30, remaining)} of {remaining} remaining
            </button>
            {remaining <= 100 && (
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200"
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
