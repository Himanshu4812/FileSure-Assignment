import {
  daysAfterFinancialYearEnd,
  diffDays,
  parseFinancialYear,
} from './dateUtils.js';
import { formatInrCompact, formatLakhs, roundClean } from './moneyUtils.js';
import type {
  DataQualityFinding,
  FinancialYearSummary,
  FindingSeverity,
  LoanRecordSummary,
  NormalizedFiling,
} from './types.js';

const LATE_ACCOUNTS_DAYS_THRESHOLD = 240; // ~8 months after 31 March (late Nov)
const EXTREME_RATIO_THRESHOLD = 10; // >= 10x single-year change

const SEVERITY_ORDER: Record<FindingSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

function makeIdFactory(): () => string {
  let seq = 1;
  return () => `DQ-${String(seq++).padStart(3, '0')}`;
}

/** Extracts trailing numeric portion of IDs like "S1190" -> 1190, or null. */
function extractNumericId(id: string): number | null {
  const match = /(\d+)$/.exec(id);
  if (!match || !match[1]) {
    return null;
  }
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Finds the nearest preceding and following valid dated filings by numeric filing ID.
 * Used purely as factual context when reporting a chronology conflict.
 */
function findNumericIdNeighbors(
  target: NormalizedFiling,
  allUnique: NormalizedFiling[],
): { prev: NormalizedFiling | null; next: NormalizedFiling | null } {
  const targetNum = extractNumericId(target.id);
  if (targetNum === null) {
    return { prev: null, next: null };
  }

  let prev: NormalizedFiling | null = null;
  let prevNum = -Infinity;
  let next: NormalizedFiling | null = null;
  let nextNum = Infinity;

  for (const item of allUnique) {
    if (item.rawIndex === target.rawIndex || !item.filed.isValid) {
      continue;
    }
    const num = extractNumericId(item.id);
    if (num === null) {
      continue;
    }
    if (num < targetNum && num > prevNum) {
      prev = item;
      prevNum = num;
    }
    if (num > targetNum && num < nextNum) {
      next = item;
      nextNum = num;
    }
  }

  return { prev, next };
}

export interface QualityCheckContext {
  normalizedFilings: NormalizedFiling[];
  financialYears: FinancialYearSummary[];
  loans: LoanRecordSummary[];
  yearGapTruncated: boolean;
  validationWarnings: string[];
  directorWarnings: Array<{
    filing: NormalizedFiling;
    message: string;
  }>;
  duplicateGroups: Array<{
    kept: NormalizedFiling;
    duplicates: NormalizedFiling[];
  }>;
  idConflictGroups: Array<{
    id: string;
    records: NormalizedFiling[];
  }>;
}

export function runQualityChecks(ctx: QualityCheckContext): DataQualityFinding[] {
  const nextId = makeIdFactory();
  const findings: DataQualityFinding[] = [];
  const activeUnique = ctx.normalizedFilings.filter(
    (f) => f.status !== 'duplicate' && f.status !== 'invalid',
  );

  // 0. Top-level validation warnings
  for (const warning of ctx.validationWarnings) {
    findings.push({
      id: nextId(),
      category: 'input_validation',
      severity: 'warning',
      title: 'Payload metadata warning',
      explanation: warning,
      affectedFilingIds: [],
      affectedRawIndices: [],
      affectedYears: [],
      handlingDecision:
        'Processing continued using a safe fallback label without modifying filing records.',
      requiresManualReview: false,
    });
  }

  if (ctx.yearGapTruncated) {
    findings.push({
      id: nextId(),
      category: 'input_validation',
      severity: 'warning',
      title: 'Financial year gap expansion capped',
      explanation:
        'The span between the earliest and latest reported financial year exceeds 100 years, which is unusually wide and likely indicates an erroneous year label.',
      affectedFilingIds: [],
      affectedRawIndices: [],
      affectedYears: [],
      handlingDecision:
        'Only reported years were retained without generating more than 100 synthetic missing-year rows.',
      requiresManualReview: true,
    });
  }

  // 1. Invalid / malformed individual records
  for (const filing of ctx.normalizedFilings) {
    if (filing.status !== 'invalid') {
      continue;
    }
    findings.push({
      id: nextId(),
      category: 'invalid_record',
      severity: 'critical',
      title: `Invalid filing record at row ${filing.rawIndex + 1}`,
      explanation: filing.recordIssues.join(' '),
      affectedFilingIds: filing.id ? [filing.id] : [],
      affectedRawIndices: [filing.rawIndex],
      affectedYears: filing.financialYear ? [filing.financialYear] : [],
      handlingDecision:
        'Raw record is retained for auditability but excluded from financial calculations and timeline totals.',
      requiresManualReview: true,
    });
  }

  // 2. Exact / effective duplicate filings (same ID + canonical content)
  for (const group of ctx.duplicateGroups) {
    const allMembers = [group.kept, ...group.duplicates];
    const originalDates = allMembers.map((m) => m.filed.original ?? 'missing');
    const uniqueDateStrings = new Set(originalDates);
    const noteOnDates =
      uniqueDateStrings.size > 1
        ? ` The records used different date strings (${[...uniqueDateStrings].join(' vs ')}) representing the same calendar date (${group.kept.filed.iso ?? 'unknown'}).`
        : '';

    findings.push({
      id: nextId(),
      category: 'duplicate',
      severity: 'warning',
      title: `Duplicate filing detected (${group.kept.id})`,
      explanation: `Filing ${group.kept.id} (${group.kept.form}${group.kept.financialYear ? `, FY ${group.kept.financialYear}` : ''}) appears ${allMembers.length} times in the source JSON with identical underlying data.${noteOnDates}`,
      affectedFilingIds: [group.kept.id],
      affectedRawIndices: allMembers.map((m) => m.rawIndex),
      affectedYears: group.kept.financialYear ? [group.kept.financialYear] : [],
      handlingDecision: `Kept row ${group.kept.rawIndex + 1} (${group.kept.filed.original ?? 'no date'}) as the canonical record and marked ${group.duplicates.length} duplicate row(s) as excluded from financial calculations. All raw records remain preserved.`,
      requiresManualReview: false,
      evidence: {
        keptRawIndex: group.kept.rawIndex,
        excludedRawIndices: group.duplicates.map((d) => String(d.rawIndex)),
        originalDates,
      },
    });
  }

  // 3. Conflicting records sharing the same ID
  for (const group of ctx.idConflictGroups) {
    findings.push({
      id: nextId(),
      category: 'duplicate',
      severity: 'critical',
      title: `Conflicting records share filing ID ${group.id}`,
      explanation: `${group.records.length} records share ID ${group.id} but contain different field values, so they cannot be treated as harmless duplicates.`,
      affectedFilingIds: [group.id],
      affectedRawIndices: group.records.map((r) => r.rawIndex),
      affectedYears: [
        ...new Set(
          group.records
            .map((r) => r.financialYear)
            .filter((fy): fy is string => Boolean(fy)),
        ),
      ],
      handlingDecision:
        'Retained all conflicting records for inspection and flagged the ID for manual verification. Only the first record is retained in automatic summaries to avoid double-counting.',
      requiresManualReview: true,
    });
  }

  // 4. Non-standard / invalid / ambiguous date formats
  for (const filing of ctx.normalizedFilings) {
    if (filing.status === 'invalid') {
      continue;
    }
    if (!filing.filed.isValid) {
      findings.push({
        id: nextId(),
        category: 'date_format',
        severity: 'warning',
        title: `Invalid or missing filing date (${filing.id})`,
        explanation:
          filing.filed.error ??
          `Filing ${filing.id} has an unparseable date (${filing.filed.original ?? 'null'}).`,
        affectedFilingIds: [filing.id],
        affectedRawIndices: [filing.rawIndex],
        affectedYears: filing.financialYear ? [filing.financialYear] : [],
        handlingDecision:
          'Preserved the original date string as reported and left the normalized ISO date as null; chronology checks cannot rely on this date.',
        requiresManualReview: true,
      });
    } else if (!filing.filed.isStandardFormat) {
      const ambiguityNote = filing.filed.isPotentiallyAmbiguous
        ? ' Because both day and month are ≤ 12, this format is also ambiguous without confirming day-first convention.'
        : ' Parsed unambiguously as DD/MM/YYYY (day > 12).';
      findings.push({
        id: nextId(),
        category: 'date_format',
        severity: filing.filed.isPotentiallyAmbiguous ? 'warning' : 'info',
        title: `Non-standard date format (${filing.id})`,
        explanation: `Filing ${filing.id} (row ${filing.rawIndex + 1}) uses "${filing.filed.original}" (${filing.filed.format.toUpperCase()}) instead of ISO YYYY-MM-DD.${ambiguityNote}`,
        affectedFilingIds: [filing.id],
        affectedRawIndices: [filing.rawIndex],
        affectedYears: filing.financialYear ? [filing.financialYear] : [],
        handlingDecision: `Parsed to ISO date ${filing.filed.iso} for sorting and comparisons while retaining the original "${filing.filed.original}" string.`,
        requiresManualReview: filing.filed.isPotentiallyAmbiguous,
        evidence: {
          originalDate: filing.filed.original,
          parsedIso: filing.filed.iso,
          format: filing.filed.format,
        },
      });
    }
  }

  // 5. Partial financial record warnings (e.g., unknown unit on active filing)
  for (const filing of ctx.normalizedFilings) {
    if (filing.status === 'invalid' || filing.recordIssues.length === 0) {
      continue;
    }
    findings.push({
      id: nextId(),
      category: 'invalid_record',
      severity: 'warning',
      title: `Field parsing issue on filing ${filing.id}`,
      explanation: filing.recordIssues.join(' '),
      affectedFilingIds: [filing.id],
      affectedRawIndices: [filing.rawIndex],
      affectedYears: filing.financialYear ? [filing.financialYear] : [],
      handlingDecision:
        'Preserved the raw filing and left only the unparseable field(s) as null.',
      requiresManualReview: true,
    });
  }

  // 6. Mixed monetary units across Accounts filings
  const unitsByYear = new Map<string, Set<string>>();
  for (const fy of ctx.financialYears) {
    if (fy.status === 'reported' && fy.originalUnit) {
      const normalized = fy.originalUnit.trim().toLowerCase();
      if (!unitsByYear.has(normalized)) {
        unitsByYear.set(normalized, new Set());
      }
      unitsByYear.get(normalized)?.add(fy.financialYear);
    }
  }
  if (unitsByYear.size > 1) {
    const breakdown = [...unitsByYear.entries()]
      .map(([unit, years]) => `${unit}: ${[...years].sort().join(', ')}`)
      .join('; ');
    const affectedIds = ctx.financialYears
      .filter((fy) => fy.status === 'reported' && fy.activeFilingId)
      .map((fy) => fy.activeFilingId as string);
    findings.push({
      id: nextId(),
      category: 'unit_consistency',
      severity: 'info',
      title: 'Mixed monetary units across financial years',
      explanation: `Accounts filings report figures in ${unitsByYear.size} different unit labels (${breakdown}). Comparing raw numbers directly without conversion would misrepresent trends.`,
      affectedFilingIds: affectedIds,
      affectedRawIndices: ctx.financialYears
        .filter((fy) => fy.activeFilingRawIndex !== null)
        .map((fy) => fy.activeFilingRawIndex as number),
      affectedYears: ctx.financialYears
        .filter((fy) => fy.status === 'reported')
        .map((fy) => fy.financialYear),
      handlingDecision:
        'Converted every reported Accounts figure into ₹ lakh using its stated unit label (rupees ÷ 100,000; lakhs × 1; crores × 100) while preserving the original reported value and unit.',
      requiresManualReview: false,
      evidence: {
        unitBreakdown: breakdown,
      },
    });
  }

  // 7. Revised / superseded Accounts filings
  for (const fy of ctx.financialYears) {
    if (fy.supersededFilings.length === 0 || !fy.activeFilingId) {
      continue;
    }
    const supersededIds = fy.supersededFilings.map((s) => s.id);
    const diffs = fy.supersededFilings.map((prev) => {
      const revDelta =
        fy.revenueLakhs !== null && prev.revenueLakhs !== null
          ? roundClean(fy.revenueLakhs - prev.revenueLakhs, 2)
          : null;
      const profitDelta =
        fy.profitLakhs !== null && prev.profitLakhs !== null
          ? roundClean(fy.profitLakhs - prev.profitLakhs, 2)
          : null;
      const revDeltaText =
        revDelta === null
          ? ''
          : `revenue ${revDelta >= 0 ? '+' : ''}${formatLakhs(revDelta)}`;
      const profitDeltaText =
        profitDelta === null
          ? ''
          : `profit ${profitDelta >= 0 ? '+' : ''}${formatLakhs(profitDelta)}`;
      return `${prev.id} (${formatLakhs(prev.revenueLakhs)} rev / ${formatLakhs(prev.profitLakhs)} profit, filed ${prev.filed.iso ?? prev.filed.original ?? 'unknown'}) → ${fy.activeFilingId} (${formatLakhs(fy.revenueLakhs)} rev / ${formatLakhs(fy.profitLakhs)} profit, filed ${fy.filed?.iso ?? fy.filed?.original ?? 'unknown'}; change: ${[revDeltaText, profitDeltaText].filter(Boolean).join(', ')})`;
    });

    findings.push({
      id: nextId(),
      category: 'revised_filing',
      severity: 'info',
      title: `Revised Accounts selected for FY ${fy.financialYear}`,
      explanation: `FY ${fy.financialYear} has multiple Accounts filings. ${diffs.join(' | ')}.`,
      affectedFilingIds: [...supersededIds, fy.activeFilingId],
      affectedRawIndices: [
        ...fy.supersededFilings.map((s) => s.rawIndex),
        ...(fy.activeFilingRawIndex !== null ? [fy.activeFilingRawIndex] : []),
      ],
      affectedYears: [fy.financialYear],
      handlingDecision: `Selected ${fy.activeFilingId}${fy.isRevised ? ' (explicitly marked Revised)' : ' (latest filing date)'} for the main financial trend and retained ${supersededIds.join(', ')} as superseded so both versions remain auditable.`,
      requiresManualReview: false,
      evidence: {
        selectedId: fy.activeFilingId,
        supersededIds,
      },
    });
  }

  // 8. Missing financial years (Accounts gaps)
  for (const fy of ctx.financialYears) {
    if (fy.status !== 'missing') {
      continue;
    }
    findings.push({
      id: nextId(),
      category: 'missing_year',
      severity: 'warning',
      title: `Missing Accounts filing for FY ${fy.financialYear}`,
      explanation: `No Accounts filing appears for FY ${fy.financialYear}, creating a gap between neighboring reported financial years.`,
      affectedFilingIds: [],
      affectedRawIndices: [],
      affectedYears: [fy.financialYear],
      handlingDecision:
        'Represented FY explicitly as missing with null revenue/profit. No figures were invented or interpolated, and consecutive YoY change for the following year is left null.',
      requiresManualReview: true,
    });
  }

  // 9. Missing Annual Return filings (grouped for readability)
  const yearsMissingAnnualReturn = ctx.financialYears
    .filter((fy) => !fy.hasAnnualReturn)
    .map((fy) => fy.financialYear);
  if (yearsMissingAnnualReturn.length > 0 && ctx.financialYears.length > 0) {
    findings.push({
      id: nextId(),
      category: 'missing_annual_return',
      severity: 'warning',
      title: `Annual return absent for ${yearsMissingAnnualReturn.length} financial year(s)`,
      explanation: `No Annual return filing is present in the JSON for: ${yearsMissingAnnualReturn.join(', ')}. As a result, shareholder counts cannot be verified year by year across those periods.`,
      affectedFilingIds: [],
      affectedRawIndices: [],
      affectedYears: yearsMissingAnnualReturn,
      handlingDecision:
        'Left hasAnnualReturn as false and shareholders as null for those years without carrying forward stale counts silently.',
      requiresManualReview: true,
    });
  }

  // 10. Suspicious financial movements (without assuming root cause)
  const reportedYears = ctx.financialYears.filter(
    (fy) => fy.status === 'reported' && fy.revenueLakhs !== null,
  );
  const flaggedAnomalyYears = new Set<string>();

  for (let i = 1; i < reportedYears.length - 1; i++) {
    const prev = reportedYears[i - 1]!;
    const curr = reportedYears[i]!;
    const next = reportedYears[i + 1]!;

    if (
      prev.revenueLakhs === null ||
      curr.revenueLakhs === null ||
      next.revenueLakhs === null ||
      prev.revenueLakhs <= 0 ||
      curr.revenueLakhs <= 0 ||
      next.revenueLakhs <= 0
    ) {
      continue;
    }

    const dropRatio = prev.revenueLakhs / curr.revenueLakhs;
    const reboundRatio = next.revenueLakhs / curr.revenueLakhs;
    const spikeFromPrevRatio = curr.revenueLakhs / prev.revenueLakhs;
    const dropToNextRatio = curr.revenueLakhs / next.revenueLakhs;

    const isSevereDipReversal =
      dropRatio >= EXTREME_RATIO_THRESHOLD &&
      reboundRatio >= EXTREME_RATIO_THRESHOLD;
    const isSevereSpikeReversal =
      spikeFromPrevRatio >= EXTREME_RATIO_THRESHOLD &&
      dropToNextRatio >= EXTREME_RATIO_THRESHOLD;

    if (!isSevereDipReversal && !isSevereSpikeReversal) {
      continue;
    }

    flaggedAnomalyYears.add(curr.financialYear);

    const revIfCrores =
      curr.originalUnit?.trim().toLowerCase() === 'lakhs'
        ? roundClean(curr.originalRevenue! * 100, 2)
        : null;
    const profitIfCrores =
      curr.originalUnit?.trim().toLowerCase() === 'lakhs' &&
      curr.originalProfit !== null
        ? roundClean(curr.originalProfit * 100, 2)
        : null;
    const possibleCroreScaleMatch =
      isSevereDipReversal &&
      revIfCrores !== null &&
      revIfCrores >= prev.revenueLakhs &&
      revIfCrores <= next.revenueLakhs;

    const scaleNote = possibleCroreScaleMatch
      ? ` As an unverified reference check only, the same numeric figures multiplied by 100 (${formatLakhs(revIfCrores)} revenue, ${formatLakhs(profitIfCrores)} profit) would sit strictly between FY ${prev.financialYear} and FY ${next.financialYear}.`
      : '';

    const directionLabel = isSevereDipReversal ? 'drop followed by rebound' : 'spike followed by drop';
    const ratioSummary = isSevereDipReversal
      ? `${dropRatio.toFixed(1)}× lower than FY ${prev.financialYear} (${formatLakhs(prev.revenueLakhs)}) and ${reboundRatio.toFixed(1)}× lower than FY ${next.financialYear} (${formatLakhs(next.revenueLakhs)})`
      : `${spikeFromPrevRatio.toFixed(1)}× higher than FY ${prev.financialYear} (${formatLakhs(prev.revenueLakhs)}) and ${dropToNextRatio.toFixed(1)}× higher than FY ${next.financialYear} (${formatLakhs(next.revenueLakhs)})`;

    findings.push({
      id: nextId(),
      category: 'financial_anomaly',
      severity: 'critical',
      title: `Extreme single-year revenue ${directionLabel} in FY ${curr.financialYear}`,
      explanation: `FY ${curr.financialYear} (${curr.activeFilingId}) reports ${formatLakhs(curr.revenueLakhs)} revenue and ${formatLakhs(curr.profitLakhs)} profit using stated unit "${curr.originalUnit}". That revenue is ${ratioSummary}. The source JSON alone does not prove why this jump occurred (for example, a unit-label error vs an actual business disruption).${scaleNote}`,
      affectedFilingIds: curr.activeFilingId ? [curr.activeFilingId] : [],
      affectedRawIndices:
        curr.activeFilingRawIndex !== null ? [curr.activeFilingRawIndex] : [],
      affectedYears: [curr.financialYear],
      handlingDecision: `Retained the reported values strictly as stated (${formatLakhs(curr.revenueLakhs)} revenue, ${formatLakhs(curr.profitLakhs)} profit) with no silent adjustment. Flagged prominently for verification against the original filed financial statement.`,
      requiresManualReview: true,
      evidence: {
        originalUnit: curr.originalUnit,
        originalRevenue: curr.originalRevenue,
        originalProfit: curr.originalProfit,
        reportedRevenueLakhs: curr.revenueLakhs,
        prevYearRevenueLakhs: prev.revenueLakhs,
        nextYearRevenueLakhs: next.revenueLakhs,
        possibleCroreScaleMatch,
        referenceIfCroresRevenueLakhs: possibleCroreScaleMatch ? revIfCrores : null,
        referenceIfCroresProfitLakhs: possibleCroreScaleMatch ? profitIfCrores : null,
      },
    });
  }

  // Secondary check: single-year >= 10x change not already covered above
  for (let i = 1; i < reportedYears.length; i++) {
    const prev = reportedYears[i - 1]!;
    const fy = reportedYears[i]!;
    if (flaggedAnomalyYears.has(fy.financialYear)) {
      continue;
    }
    if (fy.yoyRevenueChangePct !== null) {
      const absMultiplier =
        fy.yoyRevenueChangePct >= 0
          ? 1 + fy.yoyRevenueChangePct / 100
          : 1 / (1 + fy.yoyRevenueChangePct / 100);
      if (Number.isFinite(absMultiplier) && absMultiplier >= EXTREME_RATIO_THRESHOLD) {
        const prevAlreadyFlagged =
          prev.endYear === fy.startYear && flaggedAnomalyYears.has(prev.financialYear);
        const contextNote = prevAlreadyFlagged
          ? ` Note: prior FY ${prev.financialYear} is already flagged as an extreme outlier, so this swing reflects comparison against that unverified base.`
          : ' Cause cannot be confirmed from the JSON alone.';
        findings.push({
          id: nextId(),
          category: 'financial_anomaly',
          severity: prevAlreadyFlagged ? 'info' : 'warning',
          title: `Large year-over-year revenue swing in FY ${fy.financialYear}`,
          explanation: `Reported revenue changed by ${fy.yoyRevenueChangePct > 0 ? '+' : ''}${fy.yoyRevenueChangePct.toFixed(1)}% compared with the previous financial year.${contextNote}`,
          affectedFilingIds: fy.activeFilingId ? [fy.activeFilingId] : [],
          affectedRawIndices:
            fy.activeFilingRawIndex !== null ? [fy.activeFilingRawIndex] : [],
          affectedYears: [fy.financialYear],
          handlingDecision:
            'Retained the reported figure unchanged and flagged for manual review.',
          requiresManualReview: !prevAlreadyFlagged,
        });
      }
    }
  }

  // 11. Loan chronology conflicts & unmatched repayments
  for (const loan of ctx.loans) {
    if (loan.status === 'conflict') {
      const regFiling = activeUnique.find((f) => f.id === loan.registeredFilingId);
      const repFiling = activeUnique.find((f) => f.id === loan.repaidFilingId);
      const dayGap =
        loan.repaidDate && loan.registeredDate
          ? diffDays(loan.registeredDate, loan.repaidDate)
          : null;

      let sequenceHint = '';
      if (repFiling) {
        const neighbors = findNumericIdNeighbors(repFiling, activeUnique);
        if (neighbors.prev && neighbors.next) {
          sequenceHint = ` Additional filing-ID context: numerically, ${repFiling.id} falls between ${neighbors.prev.id} (dated ${neighbors.prev.filed.iso}) and ${neighbors.next.id} (dated ${neighbors.next.filed.iso}), though the true repayment date cannot be confirmed from this file alone.`;
        }
      }

      const affectedRawIndices = [regFiling?.rawIndex, repFiling?.rawIndex].filter(
        (idx): idx is number => idx !== undefined,
      );

      findings.push({
        id: nextId(),
        category: 'chronology_conflict',
        severity: 'critical',
        title: `Loan repayment dated before registration (${loan.lender})`,
        explanation: `Filing ${loan.repaidFilingId} reports repayment of a ${formatInrCompact(loan.amountInr)} loan to ${loan.lender} on ${loan.repaidDate?.original ?? 'unknown'}, which is ${dayGap !== null ? `${dayGap} days ` : ''}earlier than ${loan.registeredFilingId}'s registration date of ${loan.registeredDate?.original ?? 'unknown'}.${sequenceHint}`,
        affectedFilingIds: [loan.registeredFilingId, loan.repaidFilingId].filter(
          (id): id is string => Boolean(id),
        ),
        affectedRawIndices,
        affectedYears: [],
        handlingDecision:
          'Preserved both original dates untouched, marked the loan status as "conflict" rather than confidently "repaid", and flagged the pair for verification against the original MCA charge filings.',
        requiresManualReview: true,
        evidence: {
          lender: loan.lender,
          amountInr: loan.amountInr,
          registeredDate: loan.registeredDate?.iso ?? null,
          repaidDate: loan.repaidDate?.iso ?? null,
          daysEarlierThanRegistration: dayGap,
        },
      });
    } else if (loan.status === 'unmatched_repayment') {
      const repFiling = activeUnique.find((f) => f.id === loan.repaidFilingId);
      findings.push({
        id: nextId(),
        category: 'chronology_conflict',
        severity: 'warning',
        title: `Loan repayment without matching registration (${loan.lender})`,
        explanation: `Filing ${loan.repaidFilingId} reports repaying ${formatInrCompact(loan.amountInr)} to ${loan.lender}, but no matching Loan registered filing with the same lender and amount was found in this JSON.`,
        affectedFilingIds: loan.repaidFilingId ? [loan.repaidFilingId] : [],
        affectedRawIndices: repFiling ? [repFiling.rawIndex] : [],
        affectedYears: [],
        handlingDecision:
          'Retained the repayment event as "unmatched_repayment" without fabricating a registration entry.',
        requiresManualReview: true,
      });
    }
  }

  // 12. Late Accounts filings (based on earliest Accounts filing for the FY; no cause assumed)
  for (const fy of ctx.financialYears) {
    if (fy.status !== 'reported' || !fy.filed || !fy.activeFilingId) {
      continue;
    }
    const parsedFy = parseFinancialYear(fy.financialYear);
    if (!parsedFy) {
      continue;
    }
    const allDatesForFy = [
      { id: fy.activeFilingId, rawIndex: fy.activeFilingRawIndex, filed: fy.filed },
      ...fy.supersededFilings.map((s) => ({
        id: s.id,
        rawIndex: s.rawIndex,
        filed: s.filed,
      })),
    ].filter((entry) => entry.filed.timestampMs !== null);

    allDatesForFy.sort(
      (a, b) => (a.filed.timestampMs ?? 0) - (b.filed.timestampMs ?? 0),
    );
    const earliest = allDatesForFy[0];
    if (!earliest) {
      continue;
    }

    const daysAfter = daysAfterFinancialYearEnd(fy.financialYear, earliest.filed);
    if (daysAfter !== null && daysAfter > LATE_ACCOUNTS_DAYS_THRESHOLD) {
      findings.push({
        id: nextId(),
        category: 'late_filing',
        severity: 'info',
        title: `Accounts for FY ${fy.financialYear} filed later than typical (${earliest.id})`,
        explanation: `FY ${fy.financialYear} ended on ${parsedFy.endYear}-03-31, and the earliest Accounts filing (${earliest.id}) was filed on ${earliest.filed.iso} (${daysAfter} days after year-end). The source JSON does not state whether an extension applied or why it was filed later.`,
        affectedFilingIds: [earliest.id],
        affectedRawIndices: earliest.rawIndex !== null ? [earliest.rawIndex] : [],
        affectedYears: [fy.financialYear],
        handlingDecision:
          'Retained the filing date as reported and noted the later filing timing as context only.',
        requiresManualReview: false,
        evidence: {
          daysAfterFyEnd: daysAfter,
          filedIso: earliest.filed.iso,
        },
      });
    }
  }

  // 13. Director roster continuity warnings
  for (const dw of ctx.directorWarnings) {
    findings.push({
      id: nextId(),
      category: 'director_continuity',
      severity: 'warning',
      title: `Director timeline inconsistency (${dw.filing.id})`,
      explanation: dw.message,
      affectedFilingIds: [dw.filing.id],
      affectedRawIndices: [dw.filing.rawIndex],
      affectedYears: [],
      handlingDecision:
        'Retained the event in the timeline and flagged the state transition for review.',
      requiresManualReview: true,
    });
  }

  // Sort deterministically by severity (critical -> warning -> info), then ID.
  findings.sort((a, b) => {
    const severityDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (severityDiff !== 0) {
      return severityDiff;
    }
    return a.id.localeCompare(b.id);
  });

  return findings;
}

