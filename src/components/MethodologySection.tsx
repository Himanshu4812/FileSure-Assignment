import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronUp,
  Database,
  Files,
  ShieldCheck,
} from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';

interface MethodologySectionProps {
  result: ProcessedFilingsResult;
}

const PILLARS = [
  {
    icon: Database,
    title: 'Raw data stays raw',
    description:
      'Original records, values, and units are preserved exactly as supplied. Nothing is overwritten.',
  },
  {
    icon: Calculator,
    title: 'One consistent unit',
    description:
      'Reported amounts are normalized to ₹ lakh for comparison, with the original figure shown alongside.',
  },
  {
    icon: Files,
    title: 'Duplicates & revisions tracked',
    description:
      'Excluded records remain inspectable, and revised filings keep earlier versions visible for comparison.',
  },
  {
    icon: AlertTriangle,
    title: 'Gaps & anomalies flagged',
    description:
      'Missing years are left blank and unusual jumps are flagged — never silently corrected or estimated.',
  },
];

export function MethodologySection({ result }: MethodologySectionProps) {
  const [expanded, setExpanded] = useState(false);
  const { summary } = result;

  return (
    <section
      aria-label="Methodology and transparency"
      className="overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-mint via-brand-50/60 to-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Methodology &amp; Transparency</span>
          </div>
          <h2 className="mt-1.5 font-display text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
            How we built this story
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
            Every figure, milestone, and flag on this page is derived directly
            from the filing JSON. The same records are kept intact underneath
            the charts and summaries so you can audit the journey yourself.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-800 shadow-xs transition-colors hover:border-brand-300 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {expanded ? 'Hide method details' : 'Read the full method'}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-brand-800/80 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
          Built live from <strong>{summary.totalRawRecords}</strong> raw filing
          record{summary.totalRawRecords === 1 ? '' : 's'}
        </span>
        <span aria-hidden="true" className="text-brand-300">
          ·
        </span>
        <span>
          <strong>{summary.reportedFinancialYearCount}</strong> reported financial
          year{summary.reportedFinancialYearCount === 1 ? '' : 's'}
        </span>
        <span aria-hidden="true" className="text-brand-300">
          ·
        </span>
        <span>
          <strong>{summary.findingCounts.total}</strong> documented finding
          {summary.findingCounts.total === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-2xl border border-brand-100/80 bg-white/75 p-3.5 backdrop-blur-sm"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-brand-100">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h3 className="mt-2.5 text-xs font-bold tracking-tight text-brand-950">
                {pillar.title}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                {pillar.description}
              </p>
            </div>
          );
        })}
      </div>

      {expanded && (
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 rounded-2xl border border-brand-100 bg-white/85 p-4 text-xs leading-relaxed text-slate-600 sm:p-5 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-[13px] font-bold text-brand-950">
              Normalization and reported values
            </h3>
            <p className="mt-1">
              Amounts filed in different units are converted to a common ₹ lakh
              basis for comparison. Conversion depends on each filing&apos;s
              declared unit (crores ×100; rupees ÷1,00,000), and the untouched
              original value and unit stay visible in the detailed table and
              chart inspection panel.
            </p>
          </div>
          <div>
            <h3 className="font-display text-[13px] font-bold text-brand-950">
              Duplicates, conflicts, and revisions
            </h3>
            <p className="mt-1">
              Repeated or invalid records are not deleted from the payload; they
              are tracked with a status and kept available in the full timeline.
              When a revised or later Accounts filing exists, the latest valid
              filing becomes the active year figure while earlier versions remain
              visible in a revision comparison trail.
            </p>
          </div>
          <div>
            <h3 className="font-display text-[13px] font-bold text-brand-950">
              Missing years and unusual figures
            </h3>
            <p className="mt-1">
              A financial year with no Accounts filing is shown as missing and
              left blank rather than estimated. Sharp step changes are flagged
              for manual review without altering the reported number. Where an
              unverified ×100 scale hypothesis is offered as a chart reference,
              it is only a hypothetical overlay and never changes processed
              totals.
            </p>
          </div>
          <div>
            <h3 className="font-display text-[13px] font-bold text-brand-950">
              Loans, board changes, and limits
            </h3>
            <p className="mt-1">
              Loan entries are reconstructed from registration and repayment
              filings; a chronology conflict is explicitly not treated as
              confidently repaid. Director events are replayed in filing order to
              derive the active board. This tool organizes the supplied JSON and
              explains data-quality decisions — it does not independently verify
              the underlying statutory filings.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
