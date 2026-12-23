import type {
  FindingCategory,
  FinancialYearSummary,
  ProcessedFilingsResult,
} from '../lib/index.js';
import defaultFilingsData from '../../filings.json';

export type DisplayUnit = 'lakhs' | 'crores';

export const DEFAULT_FILINGS_JSON = JSON.stringify(defaultFilingsData, null, 2);

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Formats an ISO YYYY-MM-DD string as "11 Jul 2016", falling back safely. */
export function formatDisplayDate(iso: string | null | undefined): string {
  if (!iso) {
    return 'Date unavailable';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return iso;
  }
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = MONTHS_SHORT[monthIdx];
  if (!month) {
    return iso;
  }
  return `${day} ${month} ${year}`;
}

/** Formats a value stored in ₹ lakh into the chosen display unit (lakhs or crores). */
export function formatMoney(
  valueInLakhs: number | null,
  unit: DisplayUnit,
  opts?: { showSign?: boolean; compact?: boolean },
): string {
  if (valueInLakhs === null || !Number.isFinite(valueInLakhs)) {
    return '—';
  }
  const isNeg = valueInLakhs < 0;
  const sign = isNeg ? '−' : opts?.showSign && valueInLakhs > 0 ? '+' : '';
  const converted = unit === 'crores' ? Math.abs(valueInLakhs) / 100 : Math.abs(valueInLakhs);
  const suffix = unit === 'crores' ? ' Cr' : ' L';
  const maxDigits = unit === 'crores' ? 3 : opts?.compact ? 1 : 2;
  const minDigits = unit === 'crores' ? 2 : opts?.compact ? (converted >= 100 ? 0 : 1) : 2;

  return `${sign}₹${converted.toLocaleString('en-IN', {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })}${suffix}`;
}

/** Formats a percentage with optional leading + sign. */
export function formatPct(
  value: number | null,
  opts?: { showSign?: boolean; decimals?: number },
): string {
  if (value === null || !Number.isFinite(value)) {
    return '—';
  }
  const decimals = opts?.decimals ?? 1;
  const sign = value < 0 ? '−' : opts?.showSign && value > 0 ? '+' : '';
  return `${sign}${Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

/** Formats the original reported figure from the source JSON without modifying it. */
export function formatOriginalFigure(
  value: number | null,
  unit: string | null,
): string {
  if (value === null) {
    return '—';
  }
  const formatted = value.toLocaleString('en-IN', {
    maximumFractionDigits: 4,
  });
  return unit ? `${formatted} ${unit}` : formatted;
}

export function getCategoryLabel(category: FindingCategory): string {
  const labels: Record<FindingCategory, string> = {
    duplicate: 'Duplicate',
    date_format: 'Date Format',
    unit_consistency: 'Mixed Units',
    revised_filing: 'Revised Filing',
    missing_year: 'Missing Year',
    missing_annual_return: 'Annual Return',
    financial_anomaly: 'Anomaly',
    chronology_conflict: 'Date Conflict',
    director_continuity: 'Director Event',
    late_filing: 'Late Filing',
    invalid_record: 'Invalid Record',
    input_validation: 'Input Check',
    unresolved_ambiguity: 'Ambiguous',
  };
  return labels[category];
}

/** Finds the FY marked with a critical anomaly (e.g. S1239) if present. */
export function findAnomalousYears(result: ProcessedFilingsResult): Set<string> {
  const set = new Set<string>();
  for (const finding of result.findings) {
    if (
      finding.category === 'financial_anomaly' &&
      finding.severity === 'critical'
    ) {
      for (const fy of finding.affectedYears) {
        set.add(fy);
      }
    }
  }
  return set;
}

/** Extracts unverified ×100 reference values for charts, strictly when flagged by the processor. */
export function getUnverifiedScaleReference(
  result: ProcessedFilingsResult,
): Map<string, { revenueLakhs: number; profitLakhs: number | null; filingId: string }> {
  const refs = new Map<
    string,
    { revenueLakhs: number; profitLakhs: number | null; filingId: string }
  >();
  for (const finding of result.findings) {
    if (
      finding.category === 'financial_anomaly' &&
      finding.evidence?.possibleCroreScaleMatch === true &&
      typeof finding.evidence.referenceIfCroresRevenueLakhs === 'number' &&
      finding.affectedYears[0]
    ) {
      refs.set(finding.affectedYears[0], {
        revenueLakhs: finding.evidence.referenceIfCroresRevenueLakhs,
        profitLakhs:
          typeof finding.evidence.referenceIfCroresProfitLakhs === 'number'
            ? finding.evidence.referenceIfCroresProfitLakhs
            : null,
        filingId: finding.affectedFilingIds[0] ?? '—',
      });
    }
  }
  return refs;
}

/**
 * Generates a factual, plain-English 2–3 sentence executive narrative
 * strictly from the processed dataset (no hardcoded company facts).
 */
export function buildExecutiveNarrative(
  result: ProcessedFilingsResult,
  unit: DisplayUnit,
): string[] {
  const { summary } = result;
  const paragraphs: string[] = [];

  if (summary.totalRawRecords === 0) {
    return ['This payload contains zero filing records, so no financial story or timeline can be drawn yet.'];
  }

  const introParts: string[] = [];
  if (summary.incorporationDate) {
    introParts.push(
      `Incorporated on ${formatDisplayDate(summary.incorporationDate)}`,
    );
  }
  if (summary.firstFinancialYear && summary.lastFinancialYear) {
    const spanText =
      summary.firstFinancialYear === summary.lastFinancialYear
        ? `FY ${summary.firstFinancialYear}`
        : `FY ${summary.firstFinancialYear} to FY ${summary.lastFinancialYear}`;
    introParts.push(
      `${introParts.length > 0 ? 'with filings spanning' : 'Filings span'} ${spanText} (${summary.reportedFinancialYearCount} of ${summary.expectedFinancialYearCount} financial years reported${
        summary.missingFinancialYearCount > 0
          ? `; ${summary.missingFinancialYears.join(', ')} missing`
          : ''
      })`,
    );
  } else {
    introParts.push(
      `Contains ${summary.totalUniqueRecords} unique corporate record${summary.totalUniqueRecords === 1 ? '' : 's'} with no reported financial-year Accounts`,
    );
  }
  paragraphs.push(`${introParts.join(', ')}.`);

  const latest = summary.latestReportedYear;
  if (latest) {
    const firstReported = result.financialYears.find(
      (fy): fy is FinancialYearSummary & { revenueLakhs: number } =>
        fy.status === 'reported' && fy.revenueLakhs !== null,
    );
    const revenueText = formatMoney(latest.revenueLakhs, unit);
    const profitText = formatMoney(latest.profitLakhs, unit);
    const outcomeWord =
      latest.profitLakhs !== null && latest.profitLakhs < 0
        ? `a net loss of ${profitText}`
        : `a profit of ${profitText}`;

    if (firstReported && firstReported.financialYear !== latest.financialYear) {
      paragraphs.push(
        `As reported, revenue moved from ${formatMoney(firstReported.revenueLakhs, unit)} in FY ${firstReported.financialYear} to ${revenueText} in FY ${latest.financialYear}, generating ${outcomeWord}${
          latest.profitMarginPct !== null
            ? ` (${formatPct(latest.profitMarginPct)} margin)`
            : ''
        }.`,
      );
    } else {
      paragraphs.push(
        `In FY ${latest.financialYear}, reported revenue stood at ${revenueText} with ${outcomeWord}.`,
      );
    }
  }

  if (summary.findingCounts.critical > 0 || summary.missingFinancialYearCount > 0) {
    const notes: string[] = [];
    if (summary.findingCounts.critical > 0) {
      notes.push(
        `${summary.findingCounts.critical} critical data issue${summary.findingCounts.critical === 1 ? '' : 's'} requiring manual verification`,
      );
    }
    if (summary.findingCounts.warning > 0) {
      notes.push(
        `${summary.findingCounts.warning} warning${summary.findingCounts.warning === 1 ? '' : 's'}`,
      );
    }
    paragraphs.push(
      `Before relying on headline trends, review ${notes.join(' and ')} flagged below — raw source figures are preserved untouched.`,
    );
  }

  return paragraphs;
}

export interface SamplePreset {
  id: string;
  label: string;
  description: string;
  getText: () => string;
}

function buildStressTestJson(): string {
  const filings: Array<Record<string, unknown>> = [
    {
      id: 'L1000',
      form: 'Incorporation',
      filed: '2004-04-12',
      financial_year: null,
      directors: [
        'Asha Deshmukh',
        'Rohan Kulkarni',
        'Vikramaditya Subramanian-Krishnamurthy',
      ],
      capital_inr: 500000,
    },
  ];

  // 20 years of accounts + annual returns
  let rev = 42.5;
  for (let i = 0; i < 20; i++) {
    const startYear = 2004 + i;
    const endSuffix = String((startYear + 1) % 100).padStart(2, '0');
    const fy = `${startYear}-${endSuffix}`;
    if (i === 7) {
      // Intentional missing year
      continue;
    }
    rev = Number((rev * (i % 5 === 0 ? 0.88 : 1.18)).toFixed(2));
    const profit = Number((rev * (i % 4 === 0 ? -0.04 : 0.085)).toFixed(2));
    filings.push({
      id: `L${1100 + i * 2}`,
      form: 'Accounts',
      filed: `${startYear + 1}-10-25`,
      financial_year: fy,
      unit: i % 3 === 0 ? 'crores' : i % 3 === 1 ? 'lakhs' : 'rupees',
      revenue:
        i % 3 === 0
          ? Number((rev / 100).toFixed(3))
          : i % 3 === 1
            ? rev
            : Math.round(rev * 100000),
      profit:
        i % 3 === 0
          ? Number((profit / 100).toFixed(3))
          : i % 3 === 1
            ? profit
            : Math.round(profit * 100000),
    });
    if (i % 2 === 0) {
      filings.push({
        id: `L${1101 + i * 2}`,
        form: 'Annual return',
        filed: `${startYear + 1}-11-24`,
        financial_year: fy,
        shareholders: 2 + Math.floor(i / 2),
      });
    }
  }

  // Pad to 500 total records with share allotments
  let nextIdx = 2000;
  while (filings.length < 500) {
    const year = 2005 + (nextIdx % 20);
    const month = String(1 + (nextIdx % 12)).padStart(2, '0');
    const day = String(1 + (nextIdx % 27)).padStart(2, '0');
    filings.push({
      id: `S${nextIdx}`,
      form: 'Share allotment',
      filed: `${year}-${month}-${day}`,
      financial_year: null,
      shares: 100,
      raised_inr: 25000,
    });
    nextIdx++;
  }

  return JSON.stringify(
    {
      note: 'Synthetic stress-test dataset (500 records) generated to verify long-input handling.',
      company:
        'Dakshin Precision Engineering & Multi-Modal Logistics Solutions India Private Limited (Long-Name Stress Test)',
      filings,
    },
    null,
    2,
  );
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'default',
    label: 'Tarangini Packaging (Sample)',
    description: 'Provided 19-record dataset with all hidden data issues.',
    getText: () => DEFAULT_FILINGS_JSON,
  },
  {
    id: 'empty',
    label: 'Empty filings array',
    description: 'Valid JSON object with 0 filing records.',
    getText: () =>
      JSON.stringify(
        {
          note: 'Example empty filings payload.',
          company: 'Newly Registered Ventures Private Limited',
          filings: [],
        },
        null,
        2,
      ),
  },
  {
    id: 'malformed',
    label: 'Malformed JSON',
    description: 'Broken syntax to verify graceful error handling.',
    getText: () => '{ "company": "Broken Co", "filings": [ { "id": "F1", } ',
  },
  {
    id: 'wrong-shape',
    label: 'Wrong structure',
    description: 'Valid JSON missing the required "filings" array.',
    getText: () =>
      JSON.stringify(
        {
          company: 'Missing Array Co',
          records: [{ id: 'X1', form: 'Accounts' }],
        },
        null,
        2,
      ),
  },
  {
    id: 'conflict-ids',
    label: 'Conflicting duplicate IDs',
    description: 'Two different Accounts filings sharing the same ID.',
    getText: () =>
      JSON.stringify(
        {
          note: 'Edge-case demo: conflicting data under identical filing ID.',
          company: 'Meridian Textiles Private Limited',
          filings: [
            {
              id: 'M101',
              form: 'Incorporation',
              filed: '2021-04-10',
              financial_year: null,
              directors: ['Kavita Nair'],
              capital_inr: 100000,
            },
            {
              id: 'M205',
              form: 'Accounts',
              filed: '2023-10-15',
              financial_year: '2022-23',
              unit: 'lakhs',
              revenue: 120.5,
              profit: 11.2,
            },
            {
              id: 'M205',
              form: 'Accounts',
              filed: '2023-10-15',
              financial_year: '2022-23',
              unit: 'lakhs',
              revenue: 245.8,
              profit: 34.9,
            },
          ],
        },
        null,
        2,
      ),
  },
  {
    id: 'long-500',
    label: 'Very long dataset (500 rows)',
    description: 'Long company name, 20 FYs, missing year, and 500 filings.',
    getText: buildStressTestJson,
  },
];
