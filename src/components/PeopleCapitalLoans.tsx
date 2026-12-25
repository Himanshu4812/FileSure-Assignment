import { AlertTriangle } from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  formatDisplayDate,
  formatMoney,
  type DisplayUnit,
} from '../utils/storyFormat.js';
import { ChapterHeader } from './RedesignPrimitives.tsx';

interface PeopleCapitalLoansProps {
  result: ProcessedFilingsResult;
  unit: DisplayUnit;
  onJumpToFinding: (findingId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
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
    <section id="people" className="proto-section bg-paper-low">
      <div className="proto-wrap">
        <ChapterHeader
          number="05"
          kicker="Governance & Capital"
          title={
            <>
              People, capital &amp; <em>loans</em>
            </>
          }
          description="Reconstructed directly from director appointments, share allotments, annual returns, and charge registrations."
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr_1fr] lg:gap-14">
          {/* Directors column */}
          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-orchid">
              Board of directors · {summary.activeDirectors.length} active
            </h3>

            {directors.length === 0 ? (
              <p className="border-t border-line pt-4 text-sm text-ink-muted">
                No director events recorded in this dataset.
              </p>
            ) : (
              <div className="border-t border-line">
                {directors.map((dir) => (
                  <div
                    key={`${dir.name}-${dir.joinedDate ?? 'na'}`}
                    className="person-row flex items-center gap-4 border-b border-line py-4"
                  >
                    <div
                      className={`person-avatar${!dir.isActive ? ' is-former' : ''}`}
                      aria-hidden="true"
                    >
                      {getInitials(dir.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate font-display text-xl font-medium text-ink">
                        {dir.name}
                      </strong>
                      <span className="block text-xs text-ink-muted tabular-nums">
                        {dir.joinedDate
                          ? `Joined ${formatDisplayDate(dir.joinedDate)}`
                          : 'Join date unknown'}
                        {dir.leftDate
                          ? ` · Left ${formatDisplayDate(dir.leftDate)}`
                          : ''}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] ${
                        dir.isActive
                          ? 'border-plum/35 bg-plum/10 text-plum'
                          : 'border-line bg-paper text-ink-muted'
                      }`}
                    >
                      {dir.isActive ? 'Active' : 'Former'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Capital column */}
          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-orchid">
              Share capital &amp; equity
            </h3>

            <div className="font-display text-5xl font-medium leading-tight text-ink tabular-nums">
              {formatMoney(capital.totalReportedCapitalAndRaisedLakhs, unit)}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Combined initial paid-up capital and capital raised via reported
              share allotments.
            </p>

            <div className="mt-5 divide-y divide-line border-t border-b border-line text-sm">
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Initial capital</span>
                <b className="font-mono tabular-nums">
                  {formatMoney(capital.initialCapitalLakhs, unit)}
                </b>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Allotted raised</span>
                <b className="font-mono tabular-nums">
                  {formatMoney(capital.totalAllottedRaisedLakhs, unit)}
                </b>
              </div>
              {capital.totalSharesAllotted > 0 && (
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-ink-muted">Shares allotted</span>
                  <b className="font-mono tabular-nums">
                    {capital.totalSharesAllotted.toLocaleString('en-IN')}
                  </b>
                </div>
              )}
              <div className="flex justify-between gap-4 py-3">
                <span className="text-ink-muted">Latest shareholders</span>
                <b className="font-mono tabular-nums">
                  {capital.latestReportedShareholders !== null
                    ? `${capital.latestReportedShareholders} (${capital.latestShareholdersYear})`
                    : 'Not reported'}
                </b>
              </div>
            </div>

            {summary.missingAnnualReturnYears.length > 0 && (
              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Annual returns are absent for{' '}
                {summary.missingAnnualReturnYears.length} FY
                {summary.missingAnnualReturnYears.length === 1 ? '' : 's'}, so
                shareholder counts cannot be verified year by year.
              </p>
            )}
          </div>

          {/* Loans column */}
          <div>
            <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-orchid">
              Loans &amp; charges · {loans.length}
            </h3>

            {loans.length === 0 ? (
              <p className="border-t border-line pt-4 text-sm text-ink-muted">
                No loan registration or repayment filings present.
              </p>
            ) : (
              <div className="space-y-4">
                {loans.map((loan, idx) => {
                  const isConflict = loan.status === 'conflict';
                  const isUnmatched = loan.status === 'unmatched_repayment';
                  const linkedFinding = findLoanConflictFinding(
                    loan.registeredFilingId,
                    loan.repaidFilingId,
                  );

                  if (isConflict) {
                    return (
                      <div
                        key={`${loan.lender}-${loan.registeredFilingId ?? loan.repaidFilingId}-${idx}`}
                        className="loan-conflict-card p-6"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#ffb38a]">
                            {loan.lender}
                          </span>
                          <span className="loan-conflict-pill rounded-full border border-[#ff7a5c]/60 bg-alert/30 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#ffd7c2]">
                            Conflict
                          </span>
                        </div>
                        <div className="mt-2 font-display text-4xl font-medium text-white tabular-nums">
                          {formatMoney(loan.amountLakhs, unit)}
                        </div>
                        <div className="mt-4 divide-y divide-white/15 border-t border-b border-white/15 font-mono text-xs tabular-nums">
                          <div className="flex justify-between gap-3 py-2.5">
                            <span className="text-white/70">Registered</span>
                            <b>
                              {loan.registeredDate?.iso
                                ? formatDisplayDate(loan.registeredDate.iso)
                                : '—'}{' '}
                              ({loan.registeredFilingId})
                            </b>
                          </div>
                          <div className="flex justify-between gap-3 py-2.5">
                            <span className="text-white/70">Repaid</span>
                            <b className="text-[#ff9d7a]">
                              {loan.repaidDate?.iso
                                ? formatDisplayDate(loan.repaidDate.iso)
                                : '—'}{' '}
                              ({loan.repaidFilingId})
                            </b>
                          </div>
                        </div>
                        <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#f7e3da]">
                          <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9d7a]"
                            aria-hidden="true"
                          />
                          <p>
                            Repayment is dated <strong>before</strong>{' '}
                            registration — not marked &ldquo;repaid&rdquo;.
                            {linkedFinding && (
                              <button
                                type="button"
                                onClick={() => onJumpToFinding(linkedFinding.id)}
                                className="ml-1.5 font-semibold text-[#ffb38a] underline"
                              >
                                View {linkedFinding.id}
                              </button>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`${loan.lender}-${loan.registeredFilingId ?? loan.repaidFilingId}-${idx}`}
                      className="rounded-2xl border border-line bg-paper p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                          {loan.lender}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            isUnmatched
                              ? 'border-amber-warm/40 bg-amber-warm/10 text-amber-warm'
                              : 'border-plum/35 bg-plum/10 text-plum'
                          }`}
                        >
                          {isUnmatched ? 'Unmatched' : loan.status}
                        </span>
                      </div>
                      <div className="mt-2 font-display text-3xl font-medium tabular-nums">
                        {formatMoney(loan.amountLakhs, unit)}
                      </div>
                      <div className="mt-3 divide-y divide-line border-t border-line font-mono text-xs tabular-nums">
                        <div className="flex justify-between gap-3 py-2">
                          <span className="text-ink-muted">Registered</span>
                          <b>
                            {loan.registeredDate?.iso
                              ? formatDisplayDate(loan.registeredDate.iso)
                              : '—'}
                          </b>
                        </div>
                        <div className="flex justify-between gap-3 py-2">
                          <span className="text-ink-muted">Repaid</span>
                          <b>
                            {loan.repaidDate?.iso
                              ? formatDisplayDate(loan.repaidDate.iso)
                              : '—'}
                          </b>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
