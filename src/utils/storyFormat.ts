import type {
  FindingCategory,
  FinancialYearSummary,
  NormalizedFiling,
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

/**
 * Formats a value stored in ₹ lakh using a readable summary format:
 * large figures (≥ ₹1 Cr) in crores, smaller figures in lakhs.
 */
export function formatMoneyAdaptive(valueInLakhs: number | null): string {
  if (valueInLakhs === null || !Number.isFinite(valueInLakhs)) {
    return '—';
  }
  const sign = valueInLakhs < 0 ? '−' : '';
  const abs = Math.abs(valueInLakhs);
  if (abs >= 100) {
    const crores = abs / 100;
    return `${sign}₹${crores.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Cr`;
  }
  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} L`;
}

/** Formats a chart data label in the selected unit without currency/unit suffix. */
export function formatChartValue(
  valueInLakhs: number | null,
  unit: DisplayUnit,
): string {
  if (valueInLakhs === null || !Number.isFinite(valueInLakhs)) {
    return '—';
  }
  const converted = unit === 'crores' ? valueInLakhs / 100 : valueInLakhs;
  const sign = converted < 0 ? '−' : '';
  return `${sign}${Math.abs(converted).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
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

export function describeProfitOutcome(
  profitLakhs: number | null,
  marginPct?: number | null,
): string {
  if (profitLakhs === null) {
    return 'profit not reported';
  }
  const margin =
    marginPct !== null && marginPct !== undefined
      ? ` (${formatPct(marginPct)} margin)`
      : '';
  if (profitLakhs < 0) {
    return `a net loss of ${formatMoneyAdaptive(Math.abs(profitLakhs))}${margin}`;
  }
  return `a net profit of ${formatMoneyAdaptive(profitLakhs)}${margin}`;
}

export interface HeroCopy {
  tagline: string;
  description: string;
}

export function buildHeroCopy(result: ProcessedFilingsResult): HeroCopy {
  const { summary } = result;
  const reportedCount = summary.reportedFinancialYearCount;
  const hasRecords = summary.totalRawRecords > 0;
  const rawLabel = `${summary.totalRawRecords} raw filing record${summary.totalRawRecords === 1 ? '' : 's'}`;

  const tagline =
    reportedCount > 0
      ? `A clear, unvarnished view of a company's financial journey over ${reportedCount} reported year${reportedCount === 1 ? '' : 's'}.`
      : 'A clear, unvarnished view of a company, ready for its first reported numbers.';

  if (!hasRecords) {
    return {
      tagline,
      description:
        emittedEmptyDescription(summary.incorporationDate),
    };
  }

  const firstReported = result.financialYears.find(
    (fy): fy is FinancialYearSummary & { revenueLakhs: number } =>
      fy.status === 'reported' && fy.revenueLakhs !== null,
  );
  const latest = summary.latestReportedYear;

  if (
    firstReported &&
    latest &&
    latest.revenueLakhs !== null &&
    latest.financialYear !== firstReported.financialYear
  ) {
    return {
      tagline,
      description: `Reported revenue moved from ${formatMoneyAdaptive(firstReported.revenueLakhs)} in FY ${firstReported.financialYear} to ${formatMoneyAdaptive(latest.revenueLakhs)} in FY ${latest.financialYear}. Explore the year-by-year story built from ${rawLabel}, with every data-quality check explained openly.`,
    };
  }

  if (latest && latest.revenueLakhs !== null) {
    return {
      tagline,
      description: `In FY ${latest.financialYear}, reported revenue stood at ${formatMoneyAdaptive(latest.revenueLakhs)}. Explore the full story built from ${rawLabel}, with every data-quality check explained openly.`,
    };
  }

  return {
    tagline,
    description: `This dataset contains ${summary.totalUniqueRecords} unique corporate record${summary.totalUniqueRecords === 1 ? '' : 's'}, but no reported Accounts filing with revenue yet. Explore every corporate event and data-quality check built from ${rawLabel}.`,
  };
}

function emittedEmptyDescription(incorporationDate: string | null): string {
  return incorporationDate
    ? `Incorporated on ${formatDisplayDate(incorporationDate)}, this company has no filing records in the payload yet. Load filings to begin its financial story.`
    : 'This payload contains zero filing records, so no financial story can be drawn yet.';
}

export type TakeawayTone = 'positive' | 'warning' | 'critical' | 'neutral';

export interface KeyTakeaway {
  id: string;
  label: string;
  text: string;
  tone: TakeawayTone;
}

export function buildKeyTakeaways(
  result: ProcessedFilingsResult,
): KeyTakeaway[] {
  const { summary } = result;
  const takeaways: KeyTakeaway[] = [];
  const anomalousYears = findAnomalousYears(result);

  const revenueYears = result.financialYears.filter(
    (fy): fy is FinancialYearSummary & { revenueLakhs: number } =>
      fy.status === 'reported' && fy.revenueLakhs !== null,
  );
  const firstRevenue = revenueYears[0] ?? null;
  const latestRevenue = revenueYears[revenueYears.length - 1] ?? null;

  if (firstRevenue && latestRevenue) {
    const status =
      latestRevenue.financialYear === firstRevenue.financialYear
        ? 'unchanged'
        : latestRevenue.revenueLakhs > firstRevenue.revenueLakhs
          ? 'up'
          : latestRevenue.revenueLakhs < firstRevenue.revenueLakhs
            ? 'down'
            : 'unchanged';
    const label =
      status === 'up'
        ? 'Revenue Growth'
        : status === 'down'
          ? 'Revenue Trend'
          : 'Revenue Snapshot';
    const flagged = [...anomalousYears];
    const anomalyNote =
      flagged.length > 0
        ? ` FY ${flagged.join(', ')} ${flagged.length === 1 ? 'is' : 'are'} flagged as an unverified outlier, so comparisons involving ${flagged.length === 1 ? 'that year' : 'those years'} need manual review.`
        : '';
    const movement =
      firstRevenue.financialYear === latestRevenue.financialYear
        ? `Reported revenue in FY ${latestRevenue.financialYear} stood at ${formatMoneyAdaptive(latestRevenue.revenueLakhs)}.`
        : `Reported revenue moved from ${formatMoneyAdaptive(firstRevenue.revenueLakhs)} in FY ${firstRevenue.financialYear} to ${formatMoneyAdaptive(latestRevenue.revenueLakhs)} in FY ${latestRevenue.financialYear}.`;
    takeaways.push({
      id: 'revenue',
      label,
      text: `${movement}${anomalyNote}`,
      tone:
        anomalousYears.size > 0
          ? 'warning'
          : status === 'up'
            ? 'positive'
            : 'neutral',
    });
  } else {
    takeaways.push({
      id: 'revenue',
      label: 'Revenue Trend',
      text: 'No Accounts revenue figures were reported in the loaded filings.',
      tone: 'neutral',
    });
  }

  const profitYears = result.financialYears.filter(
    (fy): fy is FinancialYearSummary & { profitLakhs: number } =>
      fy.status === 'reported' && fy.profitLakhs !== null,
  );
  const lossYears = profitYears.filter((fy) => fy.profitLakhs < 0);
  const latest = summary.latestReportedYear;
  if (profitYears.length > 0) {
    const profitableCount = profitYears.length - lossYears.length;
    const lossList = lossYears.map((fy) => fy.financialYear);
    const lossLabel =
      lossList.length <= 3
        ? lossList.join(', ')
        : `${lossList.slice(0, 2).join(', ')} and ${lossList.length - 2} more`;
    const lossSentence =
      lossYears.length > 0
        ? `, with net losses in FY ${lossLabel}`
        : '';
    const latestSentence =
      latest && latest.profitLakhs !== null
        ? ` The latest reported year showed ${describeProfitOutcome(latest.profitLakhs, latest.profitMarginPct)}.`
        : '';
    takeaways.push({
      id: 'profit',
      label: 'Profitability',
      text: `Profitable in ${profitableCount} of ${profitYears.length} reported year${profitYears.length === 1 ? '' : 's'}${lossSentence}.${latestSentence}`,
      tone: lossYears.length > 0 ? 'warning' : 'positive',
    });
  } else {
    takeaways.push({
      id: 'profit',
      label: 'Profitability',
      text: 'No reported profit figures are available in the loaded filings.',
      tone: 'neutral',
    });
  }

  const { findingCounts } = summary;
  const severityParts: string[] = [];
  if (findingCounts.critical > 0) {
    severityParts.push(`${findingCounts.critical} critical`);
  }
  if (findingCounts.warning > 0) {
    severityParts.push(`${findingCounts.warning} warning`);
  }
  if (findingCounts.info > 0) {
    severityParts.push(`${findingCounts.info} info`);
  }
  const qualityParts: string[] = [];
  if (findingCounts.total > 0) {
    qualityParts.push(
      `${findingCounts.total} data-quality finding${findingCounts.total === 1 ? '' : 's'} flagged for review${
        severityParts.length > 0 ? ` (${severityParts.join(', ')})` : ''
      }`,
    );
  }
  if (summary.missingFinancialYears.length > 0) {
    qualityParts.push(
      `FY ${summary.missingFinancialYears.join(', ')} ${summary.missingFinancialYears.length === 1 ? 'is' : 'are'} missing and left blank rather than estimated`,
    );
  }
  if (summary.missingAnnualReturnYears.length > 0) {
    qualityParts.push(
      `annual return${summary.missingAnnualReturnYears.length === 1 ? ' is' : 's are'} absent for ${summary.missingAnnualReturnYears.length} FY${summary.missingAnnualReturnYears.length === 1 ? '' : 's'}`,
    );
  }
  takeaways.push({
    id: 'quality',
    label: 'Data Quality',
    text:
      qualityParts.length > 0
        ? `${qualityParts.join('; ')}.`
        : 'No data-quality issues, missing financial years, or missing annual returns were detected.',
    tone:
      findingCounts.critical > 0
        ? 'critical'
        : findingCounts.total > 0 ||
            summary.missingFinancialYears.length > 0 ||
            summary.missingAnnualReturnYears.length > 0
          ? 'warning'
          : 'positive',
  });

  return takeaways;
}

export type TimelineMarkerTone =
  | 'brand'
  | 'positive'
  | 'warning'
  | 'critical'
  | 'neutral';

export interface TimelineHighlight {
  key: string;
  yearLabel: string;
  title: string;
  description: string;
  tone: TimelineMarkerTone;
}

interface TimelineCandidate extends TimelineHighlight {
  sortMs: number;
  priority: number;
}

type AccountsMilestone =
  | 'anomaly'
  | 'latest'
  | 'first'
  | 'revised'
  | 'bestRevenue'
  | 'loss'
  | 'bestProfit'
  | 'worstProfit';

function isoYearLabel(iso: string | null): string {
  return iso ? iso.slice(0, 4) : '—';
}

function onDatePrefix(iso: string | null): string {
  return iso ? `On ${formatDisplayDate(iso)}, ` : '';
}

export function buildTimelineHighlights(
  result: ProcessedFilingsResult,
): TimelineHighlight[] {
  const candidates: TimelineCandidate[] = [];
  const activeFilings = result.timelineFilings;
  const unknownDateMs = Date.UTC(9999, 0, 1);

  const directorGroups = new Map<string, NormalizedFiling[]>();
  for (const filing of activeFilings) {
    const form = filing.form.toLowerCase();
    if (form !== 'director joined' && form !== 'director left') continue;
    const key = filing.filed.iso ?? `unknown-${filing.rawIndex}`;
    const group = directorGroups.get(key);
    if (group) {
      group.push(filing);
    } else {
      directorGroups.set(key, [filing]);
    }
  }
  for (const [dateKey, group] of directorGroups) {
    const joined = group
      .filter((filing) => filing.form.toLowerCase() === 'director joined')
      .map((filing) => filing.directorName ?? 'Director');
    const left = group
      .filter((filing) => filing.form.toLowerCase() === 'director left')
      .map((filing) => filing.directorName ?? 'Director');
    const first = group[0];
    if (!first || (joined.length === 0 && left.length === 0)) continue;
    const parts: string[] = [];
    if (joined.length > 0) {
      parts.push(`${joined.join(', ')} joined the board`);
    }
    if (left.length > 0) {
      parts.push(`${left.join(', ')} stepped down`);
    }
    const datePrefix = onDatePrefix(first.filed.iso);
    const description = `${datePrefix}${parts.join('; ')}.`;
    candidates.push({
      key: `directors-${dateKey}`,
      yearLabel: dateKey.startsWith('unknown-')
        ? '—'
        : isoYearLabel(first.filed.iso),
      title: 'Board change',
      description: description.charAt(0).toUpperCase() + description.slice(1),
      tone: 'brand',
      sortMs: first.filed.timestampMs ?? unknownDateMs,
      priority: 50,
    });
  }

  for (const [index, loan] of result.loans.entries()) {
    const regIso = loan.registeredDate?.iso ?? null;
    const regMs = loan.registeredDate?.timestampMs ?? null;
    const repIso = loan.repaidDate?.iso ?? null;
    const repMs = loan.repaidDate?.timestampMs ?? null;
    const amountText = formatMoneyAdaptive(loan.amountLakhs);
    const lender = loan.lender || 'Unknown lender';

    let title: string;
    let description: string;
    let tone: TimelineMarkerTone = 'brand';
    let priority = 45;
    let eventIso: string | null;
    let eventMs: number | null;

    if (loan.status === 'conflict') {
      title = 'Loan chronology conflict';
      description = `Charge with ${lender} for ${amountText} was registered${regIso ? ` on ${formatDisplayDate(regIso)}` : ' on an unknown date'}, but repayment is dated${repIso ? ` ${formatDisplayDate(repIso)}` : ' earlier / unknown'}. The order is inconsistent and flagged for manual review; this loan is not treated as confidently repaid.`;
      tone = 'critical';
      priority = 95;
      eventIso = regIso ?? repIso;
      eventMs = regMs ?? repMs;
    } else if (loan.status === 'repaid') {
      title = 'Loan repaid';
      description = `Charge with ${lender} for ${amountText} was registered${regIso ? ` on ${formatDisplayDate(regIso)}` : ''} and recorded as repaid${repIso ? ` on ${formatDisplayDate(repIso)}` : ''}.`;
      tone = 'positive';
      priority = 48;
      eventIso = repIso ?? regIso;
      eventMs = repMs ?? regMs;
    } else if (loan.status === 'unmatched_repayment') {
      title = 'Unmatched loan repayment';
      description = `Repayment to ${lender} for ${amountText} was recorded${repIso ? ` on ${formatDisplayDate(repIso)}` : ''} without a matching registered charge.`;
      tone = 'warning';
      priority = 58;
      eventIso = repIso ?? regIso;
      eventMs = repMs ?? regMs;
    } else {
      title = 'Loan registered';
      description = `Charge with ${lender} for ${amountText} was registered${regIso ? ` on ${formatDisplayDate(regIso)}` : ''}. No repayment has been recorded.`;
      tone = 'brand';
      eventIso = regIso;
      eventMs = regMs;
    }

    candidates.push({
      key: `loan-${index}-${loan.registeredFilingId ?? loan.repaidFilingId ?? lender}`,
      yearLabel: isoYearLabel(eventIso),
      title,
      description,
      tone,
      sortMs: eventMs ?? unknownDateMs,
      priority,
    });
  }

  const handledForms = new Set([
    'accounts',
    'annual return',
    'director joined',
    'director left',
    'loan registered',
    'loan repaid',
  ]);
  for (const filing of activeFilings) {
    const form = filing.form.toLowerCase();
    if (handledForms.has(form)) continue;
    const dateText = filing.filed.iso
      ? formatDisplayDate(filing.filed.iso)
      : null;
    let title = filing.form;
    let description = describeFiling(filing, 'lakhs');
    let priority = 30;

    if (form === 'incorporation') {
      title = 'Company incorporated';
      const capitalText =
        filing.capitalLakhs !== null
          ? `${formatMoneyAdaptive(filing.capitalLakhs)} initial capital`
          : 'capital not reported';
      const directorText =
        filing.directors && filing.directors.length > 0
          ? ` Initial directors: ${filing.directors.join(', ')}.`
          : '';
      description = `${dateText ? `Incorporated on ${dateText}` : 'Incorporated'} with ${capitalText}.${directorText}`;
      priority = 90;
    } else if (form === 'share allotment') {
      title = 'Share allotment';
      const sharesText =
        filing.shares !== null
          ? `${filing.shares.toLocaleString('en-IN')} shares`
          : 'shares';
      description = `${onDatePrefix(filing.filed.iso)}allotted ${sharesText} and raised ${formatMoneyAdaptive(filing.raisedLakhs)}.`;
      description = description.charAt(0).toUpperCase() + description.slice(1);
      priority = 42;
    }

    candidates.push({
      key: `filing-${filing.rawIndex}`,
      yearLabel: isoYearLabel(filing.filed.iso),
      title,
      description,
      tone: 'brand',
      sortMs: filing.filed.timestampMs ?? unknownDateMs,
      priority,
    });
  }

  const { summary } = result;
  const anomalyYears = findAnomalousYears(result);
  const reportedWithRevenue = result.financialYears.filter(
    (fy): fy is FinancialYearSummary & { revenueLakhs: number } =>
      fy.status === 'reported' && fy.revenueLakhs !== null,
  );
  const firstReported = reportedWithRevenue[0] ?? null;
  const latest = summary.latestReportedYear;

  for (const fy of reportedWithRevenue) {
    const milestones: Array<{ kind: AccountsMilestone; priority: number }> = [];
    if (anomalyYears.has(fy.financialYear)) {
      milestones.push({ kind: 'anomaly', priority: 100 });
    }
    if (latest?.financialYear === fy.financialYear) {
      milestones.push({ kind: 'latest', priority: 85 });
    }
    if (firstReported?.financialYear === fy.financialYear) {
      milestones.push({ kind: 'first', priority: 80 });
    }
    if (fy.isRevised) {
      milestones.push({ kind: 'revised', priority: 70 });
    }
    if (summary.bestRevenueYear?.financialYear === fy.financialYear) {
      milestones.push({ kind: 'bestRevenue', priority: 65 });
    }
    if (fy.profitLakhs !== null && fy.profitLakhs < 0) {
      milestones.push({ kind: 'loss', priority: 60 });
    }
    if (summary.bestProfitYear?.financialYear === fy.financialYear) {
      milestones.push({ kind: 'bestProfit', priority: 55 });
    }
    if (summary.worstProfitYear?.financialYear === fy.financialYear) {
      milestones.push({ kind: 'worstProfit', priority: 50 });
    }
    if (milestones.length === 0) continue;
    milestones.sort(
      (a, b) => b.priority - a.priority || a.kind.localeCompare(b.kind),
    );
    const milestone = milestones[0];
    if (!milestone) continue;

    const outcome = describeProfitOutcome(fy.profitLakhs, fy.profitMarginPct);
    const revenue = formatMoneyAdaptive(fy.revenueLakhs);
    let title: string;
    let description: string;
    let tone: TimelineMarkerTone = 'brand';

    switch (milestone.kind) {
      case 'anomaly': {
        title = 'Unusual accounts movement flagged';
        const unitText = fy.originalUnit
          ? ` in "${fy.originalUnit}" units`
          : '';
        description = `FY ${fy.financialYear} reported revenue of ${revenue} and ${outcome}${unitText}. The sharp move is flagged as an unusual anomaly; figures are retained as reported for manual review.`;
        tone = 'critical';
        break;
      }
      case 'latest':
        title = 'Latest reported financial year';
        description = `FY ${fy.financialYear}: revenue of ${revenue}; ${outcome}.`;
        tone =
          fy.profitLakhs !== null && fy.profitLakhs < 0
            ? 'warning'
            : 'positive';
        break;
      case 'first':
        title = 'First reported financial year';
        description = `FY ${fy.financialYear}: revenue of ${revenue}; ${outcome}.`;
        tone =
          fy.profitLakhs !== null && fy.profitLakhs < 0
            ? 'warning'
            : 'brand';
        break;
      case 'revised':
        title = 'Revised accounts filed';
        description = `Revised Accounts for FY ${fy.financialYear} report revenue of ${revenue} and ${outcome}. Earlier versions remain visible for comparison.`;
        tone = 'brand';
        break;
      case 'loss':
        title = 'Net loss reported';
        description = `FY ${fy.financialYear}: revenue of ${revenue}; ${outcome}.`;
        tone = 'warning';
        break;
      case 'bestRevenue':
        title = 'Peak reported revenue';
        description = `FY ${fy.financialYear}: peak revenue of ${revenue}; ${outcome}.`;
        tone = 'positive';
        break;
      case 'bestProfit':
        if (fy.profitLakhs !== null && fy.profitLakhs < 0) {
          title = 'Highest reported result';
          description = `FY ${fy.financialYear}: ${outcome} on revenue of ${revenue}.`;
          tone = 'warning';
        } else {
          title = 'Peak reported profit';
          description = `FY ${fy.financialYear}: ${outcome} on revenue of ${revenue}.`;
          tone = 'positive';
        }
        break;
      default:
        title = 'Lowest reported profit';
        description = `FY ${fy.financialYear}: ${outcome} on revenue of ${revenue}.`;
        tone = 'warning';
        break;
    }

    const sortMs =
      fy.filed?.timestampMs ?? Date.UTC(fy.endYear, 2, 31);
    candidates.push({
      key: `fy-${fy.financialYear}`,
      yearLabel: fy.financialYear,
      title,
      description,
      tone,
      sortMs,
      priority: milestone.priority,
    });
  }

  const top = [...candidates]
    .sort((a, b) => b.priority - a.priority || a.sortMs - b.sortMs)
    .slice(0, 7)
    .sort(
      (a, b) =>
        a.sortMs - b.sortMs ||
        b.priority - a.priority ||
        a.key.localeCompare(b.key),
    );

  return top.map((item) => ({
    key: item.key,
    yearLabel: item.yearLabel,
    title: item.title,
    description: item.description,
    tone: item.tone,
  }));
}

export function describeFiling(
  filing: NormalizedFiling,
  unit: DisplayUnit,
): string {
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
      ? formatOriginalFigure(
          filing.revenue.originalValue,
          filing.revenue.originalUnit,
        )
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
