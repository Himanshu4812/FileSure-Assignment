import { AlertTriangle, Coins, Landmark, Users } from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  formatDisplayDate,
  formatMoney,
  type DisplayUnit,
} from '../utils/storyFormat.js';

interface PeopleCapitalLoansProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onJumpToFinding: (findingId: string) => void;
}

export function PeopleCapitalLoans({
  result,
  unit,
  onJumpToFinding,
}: PeopleCapitalLoansProps) {
  const { directors, capital, loans, summary } = result;

  const findLoanConflictFinding = (regId: string | null, repId: string | null) =>
    result.findings.find(
      (f) =>
        f.category === 'chronology_conflict' &&
        ((regId && f.affectedFilingIds.includes(regId)) ||
          (repId && f.affectedFilingIds.includes(repId))),
    );

  return (
    <section
      id="people"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      {/* Directors */}
      <div className="rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Directors</span>
          </div>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-800 ring-1 ring-brand-100 tabular-nums">
            {summary.activeDirectors.length} active
          </span>
        </div>

        {directors.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No director events recorded in this dataset.
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {directors.map((dir) => (
              <li
                key={`${dir.name}-${dir.joinedDate ?? 'na'}`}
                className="flex items-start justify-between gap-2 rounded-2xl border border-brand-100/70 bg-brand-50/25 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-brand-950 sm:text-[13px]" title={dir.name}>
                    {dir.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {dir.joinedDate
                      ? `Joined ${formatDisplayDate(dir.joinedDate)}`
                      : 'Join date unknown'}
                    {dir.leftDate ? ` · Left ${formatDisplayDate(dir.leftDate)}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    dir.isActive
                      ? 'bg-brand-100 text-brand-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {dir.isActive ? 'Active' : 'Former'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Capital & Shareholding */}
      <div className="rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Capital &amp; Equity</span>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="flex items-baseline justify-between gap-2 border-b border-brand-100/70 pb-2.5">
            <dt className="text-slate-500">Initial paid-up capital</dt>
            <dd className="font-semibold text-brand-950 tabular-nums">
              {formatMoney(capital.initialCapitalLakhs, unit)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-b border-brand-100/70 pb-2.5">
            <dt className="text-slate-500">Raised via allotments</dt>
            <dd className="text-right tabular-nums">
              <span className="font-semibold text-brand-950">
                {formatMoney(capital.totalAllottedRaisedLakhs, unit)}
              </span>
              {capital.totalSharesAllotted > 0 && (
                <span className="block text-[10px] text-slate-400">
                  {capital.totalSharesAllotted.toLocaleString('en-IN')} shares
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2 border-b border-brand-100/70 pb-2.5">
            <dt className="font-medium text-slate-700">Combined reported</dt>
            <dd className="font-display text-sm font-bold text-brand-900 tabular-nums">
              {formatMoney(capital.totalReportedCapitalAndRaisedLakhs, unit)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-slate-500">Latest shareholders</dt>
            <dd className="text-right tabular-nums">
              {capital.latestReportedShareholders !== null ? (
                <>
                  <span className="font-semibold text-brand-950">
                    {capital.latestReportedShareholders}
                  </span>
                  <span className="ml-1 text-[10px] text-slate-400">
                    (FY {capital.latestShareholdersYear})
                  </span>
                </>
              ) : (
                <span className="text-slate-400">Not reported</span>
              )}
            </dd>
          </div>
        </dl>

        {summary.missingAnnualReturnYears.length > 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
            Annual returns are absent for{' '}
            {summary.missingAnnualReturnYears.length} FY
            {summary.missingAnnualReturnYears.length === 1 ? '' : 's'}, so
            shareholder counts cannot be verified year by year.
          </p>
        )}
      </div>

      {/* Loans & Charges */}
      <div className="rounded-3xl border border-brand-100/80 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Loans &amp; Charges</span>
          </div>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-800 ring-1 ring-brand-100 tabular-nums">
            {loans.length} record{loans.length === 1 ? '' : 's'}
          </span>
        </div>

        {loans.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No loan registration or repayment filings present.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {loans.map((loan, idx) => {
              const isConflict = loan.status === 'conflict';
              const isUnmatched = loan.status === 'unmatched_repayment';
              const linkedFinding = findLoanConflictFinding(
                loan.registeredFilingId,
                loan.repaidFilingId,
              );

              return (
                <li
                  key={`${loan.lender}-${loan.registeredFilingId ?? loan.repaidFilingId}-${idx}`}
                  className={`rounded-2xl border p-3.5 ${
                    isConflict
                      ? 'border-red-200 bg-red-50/50'
                      : isUnmatched
                        ? 'border-amber-200 bg-amber-50/50'
                        : 'border-brand-100/70 bg-brand-50/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-brand-950 sm:text-[13px]">
                        {loan.lender}
                      </p>
                      <p className="mt-0.5 font-display text-base font-bold text-brand-950 tabular-nums">
                        {formatMoney(loan.amountLakhs, unit)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isConflict
                          ? 'bg-red-100 text-red-800'
                          : isUnmatched
                            ? 'bg-amber-100 text-amber-900'
                            : loan.status === 'repaid'
                              ? 'bg-brand-100 text-brand-800'
                              : 'bg-brand-50 text-brand-800 ring-1 ring-brand-100'
                      }`}
                    >
                      {isConflict
                        ? 'Conflict'
                        : isUnmatched
                          ? 'Unmatched'
                          : loan.status === 'repaid'
                            ? 'Repaid'
                            : loan.status === 'open'
                              ? 'Open'
                              : loan.status}
                    </span>
                  </div>

                  <dl className="mt-2.5 space-y-1 text-[11px] tabular-nums">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Registered</dt>
                      <dd className="text-brand-950">
                        {loan.registeredDate?.iso
                          ? formatDisplayDate(loan.registeredDate.iso)
                          : '—'}{' '}
                        {loan.registeredFilingId && (
                          <span className="font-mono text-[10px] text-slate-500">
                            ({loan.registeredFilingId})
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Repaid</dt>
                      <dd className={isConflict ? 'font-semibold text-red-800' : 'text-brand-950'}>
                        {loan.repaidDate?.iso
                          ? formatDisplayDate(loan.repaidDate.iso)
                          : '—'}{' '}
                        {loan.repaidFilingId && (
                          <span className="font-mono text-[10px] opacity-75">
                            ({loan.repaidFilingId})
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {isConflict && (
                    <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-white/80 px-2.5 py-2 text-[11px] leading-snug text-red-900">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                        aria-hidden="true"
                      />
                      <div>
                        Repayment is dated <strong>before</strong> registration —
                        not marked &ldquo;repaid&rdquo;.
                        {linkedFinding && (
                          <button
                            type="button"
                            onClick={() => onJumpToFinding(linkedFinding.id)}
                            className="ml-1 font-semibold text-red-800 underline"
                          >
                            View {linkedFinding.id}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
