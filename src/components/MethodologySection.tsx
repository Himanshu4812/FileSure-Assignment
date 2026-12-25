import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import { ChapterHeader } from './RedesignPrimitives.tsx';

interface MethodologySectionProps {
  result: ProcessedFilingsResult;
}

const PILLARS = [
  {
    num: '01',
    title: 'Raw data stays raw',
    description:
      'Original records, values, and units are preserved exactly as supplied. Nothing is silently overwritten or deleted.',
  },
  {
    num: '02',
    title: 'One consistent unit',
    description:
      'Reported amounts are normalized to ₹ lakh for comparison, with the untouched original figure shown alongside.',
  },
  {
    num: '03',
    title: 'Duplicates & revisions tracked',
    description:
      'Excluded records remain inspectable, and revised filings keep earlier versions visible for side-by-side comparison.',
  },
  {
    num: '04',
    title: 'Gaps & anomalies flagged',
    description:
      'Missing years stay blank and unusual jumps are flagged for manual review — never invented or estimated.',
  },
];

export function MethodologySection({ result }: MethodologySectionProps) {
  const [expanded, setExpanded] = useState(false);
  const { summary } = result;

  return (
    <section
      id="method"
      aria-label="Methodology and transparency"
      className="proto-dark proto-section"
    >
      <div className="proto-wrap">
        <ChapterHeader
          number="06"
          kicker="Methodology & Transparency"
          title={
            <>
              How we built <em>this story</em>
            </>
          }
          description={`Built live from ${summary.totalRawRecords} raw filing record${summary.totalRawRecords === 1 ? '' : 's'}, ${summary.reportedFinancialYearCount} reported financial year${summary.reportedFinancialYearCount === 1 ? '' : 's'}, and ${summary.findingCounts.total} documented finding${summary.findingCounts.total === 1 ? '' : 's'}.`}
          dark
        />

        <div className="proto-principles">
          {PILLARS.map((pillar) => (
            <div key={pillar.num} className="proto-principle">
              <span className="p-num">{pillar.num}</span>
              <h4 className="mt-4 font-display text-2xl font-medium text-white">
                {pillar.title}
              </h4>
              <p className="mt-2.5 text-sm leading-relaxed text-canvas/78">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            aria-expanded={expanded}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-lilac/55 px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-lilac transition-all hover:bg-orchid hover:border-orchid hover:text-white"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{expanded ? 'Hide method details' : 'Read the full method'}</span>
          </button>

          {expanded && (
            <div className="mt-6 grid grid-cols-1 gap-8 border-t border-white/20 pt-6 text-sm leading-relaxed text-canvas/80 lg:grid-cols-2">
              <div>
                <h3 className="font-display text-xl text-white">
                  Normalization and reported values
                </h3>
                <p className="mt-2">
                  Amounts filed in different units are converted to a common ₹
                  lakh basis for comparison (crores ×100; rupees ÷1,00,000), and
                  the untouched original value and unit stay visible in the
                  detailed table and chart inspection panel.
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl text-white">
                  Duplicates, conflicts, and revisions
                </h3>
                <p className="mt-2">
                  Repeated or invalid records are never deleted from the payload;
                  they are tracked with a status and remain inspectable in the
                  timeline. When a revised Accounts filing exists, the latest
                  valid filing becomes active while earlier versions stay in the
                  revision comparison trail.
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl text-white">
                  Missing years and unusual figures
                </h3>
                <p className="mt-2">
                  A financial year with no Accounts filing is shown as missing
                  and left blank rather than estimated. Sharp step changes are
                  flagged for manual review without altering the reported
                  number. Any ×100 reference overlay is strictly visual.
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl text-white">
                  Loans, board changes, and limits
                </h3>
                <p className="mt-2">
                  Loan entries are reconstructed from registration and repayment
                  filings; a chronology conflict is explicitly not marked as
                  confidently repaid. Director events are replayed in filing
                  order to derive the active board.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
