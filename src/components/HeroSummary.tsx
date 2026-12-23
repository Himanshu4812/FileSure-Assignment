import {
  AlertTriangle,
  ArrowDownRight,
  Building2,
  Calendar,
  CircleDollarSign,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  buildHeroCopy,
  buildKeyTakeaways,
  findAnomalousYears,
  formatDisplayDate,
  formatMoneyAdaptive,
  formatPct,
  type TakeawayTone,
} from '../utils/storyFormat.js';
import corporateBuilding from '../assets/corporate-building.jpg';

interface HeroSummaryProps {
  result: ProcessedFilingsResult;
  onJumpToFinding: (findingId: string) => void;
}

const TAKEAWAY_DOT_STYLES: Record<TakeawayTone, string> = {
  positive: 'bg-brand-600',
  warning: 'bg-amber-500',
  critical: 'bg-red-600',
  neutral: 'bg-slate-400',
};

export function HeroSummary({
  result,
  onJumpToFinding,
}: HeroSummaryProps) {
  const { summary, capital } = result;
  const heroCopy = buildHeroCopy(result);
  const takeaways = buildKeyTakeaways(result);
  const latest = summary.latestReportedYear;
  const anomalousYears = findAnomalousYears(result);
  const criticalFindings = result.findings.filter(
    (finding) => finding.severity === 'critical',
  );

  const latestIdx = latest
    ? result.financialYears.findIndex(
        (fy) => fy.financialYear === latest.financialYear,
      )
    : -1;
  const prevFy = latestIdx > 0 ? result.financialYears[latestIdx - 1] : null;
  const yoyBaseFlagged = Boolean(
    prevFy && anomalousYears.has(prevFy.financialYear),
  );

  const latestProfitNegative =
    latest?.profitLakhs !== null &&
    latest?.profitLakhs !== undefined &&
    latest.profitLakhs < 0;
  const activeDirectors = summary.activeDirectors;
  const latestShareholders = capital.latestReportedShareholders;

  const metaChipClass =
    'inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/85 ring-1 ring-white/15 backdrop-blur-sm';

  return (
    <section id="story" className="space-y-4 sm:space-y-5">
      {/* Hero with realistic corporate building photo and floating info card */}
      <div className="relative overflow-hidden rounded-3xl border border-brand-900/40 bg-brand-950 shadow-lg shadow-brand-950/10">
        <img
          src={corporateBuilding}
          alt="Corporate office building"
          width={1200}
          height={800}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/90 to-brand-900/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-brand-950/75 via-transparent to-brand-950/25"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-5 p-5 sm:gap-6 sm:p-7 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:p-8">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-100 ring-1 ring-brand-300/25">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Company Story
              </span>
              {summary.sourceNote && (
                <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-100 ring-1 ring-amber-300/30">
                  Synthetic sample data
                </span>
              )}
            </div>

            <h1 className="mt-3.5 font-display text-[1.65rem] font-extrabold leading-[1.12] tracking-tight text-white break-words sm:text-3xl lg:text-[2.35rem]">
              {summary.companyName}
            </h1>

            <p className="mt-2 text-sm font-medium text-brand-100/90">
              {heroCopy.tagline}
            </p>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-white/75 sm:text-sm">
              {heroCopy.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {summary.incorporationDate && (
                <span className={metaChipClass}>
                  <Calendar className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
                  Inc. {formatDisplayDate(summary.incorporationDate)}
                </span>
              )}
              {summary.firstFinancialYear && summary.lastFinancialYear && (
                <span className={`${metaChipClass} tabular-nums`}>
                  FY {summary.firstFinancialYear} – {summary.lastFinancialYear}
                </span>
              )}
              {summary.missingFinancialYears.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-100 ring-1 ring-amber-300/30 tabular-nums">
                  {summary.missingFinancialYears.length} missing FY
                </span>
              )}
            </div>
          </div>

          <div className="w-full shrink-0 rounded-2xl border border-white/40 bg-white/95 p-3.5 shadow-2xl shadow-black/20 backdrop-blur-md lg:w-[340px]">
            <dl className="grid grid-cols-3 gap-3">
              <div className="min-w-0">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Incorporated
                </dt>
                <dd className="mt-1 font-display text-[11px] font-bold leading-snug tracking-tight text-brand-950 tabular-nums sm:text-xs">
                  {summary.incorporationDate
                    ? formatDisplayDate(summary.incorporationDate)
                    : 'Not reported'}
                </dd>
              </div>
              <div className="min-w-0 border-l border-brand-100 pl-3">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Initial Capital
                </dt>
                <dd className="mt-1 font-display text-[11px] font-bold leading-snug tracking-tight text-brand-950 tabular-nums sm:text-xs">
                  {formatMoneyAdaptive(capital.initialCapitalLakhs)}
                </dd>
              </div>
              <div className="min-w-0 border-l border-brand-100 pl-3">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Total Filings
                </dt>
                <dd className="mt-1 font-display text-[11px] font-bold leading-snug tracking-tight text-brand-950 tabular-nums sm:text-xs">
                  {summary.totalRawRecords.toLocaleString('en-IN')}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* 4 Headline KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand-100/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-500 sm:text-[11px] sm:tracking-wider">
              Latest Revenue
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-brand-950 tabular-nums sm:text-2xl">
            {latest ? formatMoneyAdaptive(latest.revenueLakhs) : '—'}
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
                    className={`ml-1 font-semibold ${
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

        <div className="rounded-2xl border border-brand-100/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-500 sm:text-[11px] sm:tracking-wider">
              Latest Profit
            </span>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                latestProfitNegative
                  ? 'bg-red-50 text-red-700'
                  : 'bg-brand-50 text-brand-700'
              }`}
            >
              <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p
            className={`mt-2 font-display text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl ${
              latestProfitNegative ? 'text-red-700' : 'text-brand-950'
            }`}
          >
            {latest ? formatMoneyAdaptive(latest.profitLakhs) : '—'}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-slate-500 tabular-nums">
            {latest && latest.profitMarginPct !== null
              ? `${formatPct(latest.profitMarginPct)} net margin`
              : latest && latest.profitLakhs !== null
                ? 'Margin not computed'
                : 'No Profit data'}
            {summary.lossYears.length > 0 && (
              <span className="text-slate-400">
                {' '}
                · {summary.lossYears.length} loss yr
                {summary.lossYears.length === 1 ? '' : 's'}
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-100/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-500 sm:text-[11px] sm:tracking-wider">
              Total Shareholders
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-brand-950 tabular-nums sm:text-2xl">
            {latestShareholders !== null
              ? latestShareholders.toLocaleString('en-IN')
              : '—'}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-slate-500 tabular-nums">
            {latestShareholders !== null
              ? `Latest reported${capital.latestShareholdersYear ? ` · FY ${capital.latestShareholdersYear}` : ''}`
              : 'No annual return count'}
          </p>
        </div>

        <div className="rounded-2xl border border-brand-100/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-500 sm:text-[11px] sm:tracking-wider">
              Current Directors
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-xl font-extrabold tracking-tight text-brand-950 tabular-nums sm:text-2xl">
            {activeDirectors.length}
          </p>
          <p
            className="mt-1 truncate text-[11px] leading-snug text-slate-500"
            title={activeDirectors.join(', ')}
          >
            {activeDirectors.length > 0
              ? activeDirectors.join(', ')
              : 'No active directors on record'}
          </p>
        </div>
      </div>

      {/* Key Takeaways */}
      <div className="rounded-2xl border border-brand-100 bg-mint/80 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-800 text-white shadow-xs">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="font-display text-sm font-bold tracking-tight text-brand-950 sm:text-[15px]">
            Key Takeaways
          </h2>
        </div>
        <ul className="mt-3 space-y-2.5">
          {takeaways.map((takeaway) => (
            <li
              key={takeaway.id}
              className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700"
            >
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${TAKEAWAY_DOT_STYLES[takeaway.tone]}`}
                aria-hidden="true"
              />
              <p>
                <span className="font-semibold text-brand-950">
                  {takeaway.label}:
                </span>{' '}
                {takeaway.text}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Critical findings alert */}
      {criticalFindings.length > 0 && (
        <div
          role="region"
          aria-label="Critical data findings requiring review"
          className="rounded-2xl border border-red-200 bg-red-50/80 p-4 shadow-xs sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-red-800">
                {criticalFindings.length} critical item
                {criticalFindings.length === 1 ? '' : 's'} need manual
                verification
              </p>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {criticalFindings.map((finding) => (
                  <li key={finding.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToFinding(finding.id)}
                      className="group flex w-full items-center gap-2 rounded-xl border border-red-200/80 bg-white/70 px-3 py-2 text-left text-xs font-medium text-red-900 transition-colors hover:border-red-300 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:text-[13px]"
                    >
                      <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-800">
                        {finding.id}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">
                        {finding.title}
                      </span>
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
