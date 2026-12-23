import {
  formatFinancialYear,
  parseFilingDate,
  parseFinancialYear,
} from './dateUtils.js';
import {
  buildNormalizedMoneyField,
  inrToLakhs,
  normalizeUnitLabel,
  roundClean,
} from './moneyUtils.js';
import { runQualityChecks } from './qualityChecks.js';
import type {
  CapitalSummary,
  DirectorSummary,
  FinancialYearSummary,
  HeadlineSummary,
  LoanRecordSummary,
  NormalizedFiling,
  ProcessedFilingsResult,
  RawFilingRecord,
  SupersededAccountsSummary,
} from './types.js';
import {
  asFiniteNumber,
  asNonEmptyString,
  isRecordObject,
  validatePayload,
} from './validation.js';

const MAX_YEAR_SPAN = 100;
const REVISED_NOTE_RE = /\b(revis(?:ed|ion)|restat(?:ed|ement)|amend(?:ed|ment))\b/i;

function isAccountsForm(form: string): boolean {
  return form.trim().toLowerCase() === 'accounts';
}

function isAnnualReturnForm(form: string): boolean {
  return form.trim().toLowerCase() === 'annual return';
}

function isIncorporationForm(form: string): boolean {
  return form.trim().toLowerCase() === 'incorporation';
}

function isShareAllotmentForm(form: string): boolean {
  return form.trim().toLowerCase() === 'share allotment';
}

function isLoanRegisteredForm(form: string): boolean {
  return form.trim().toLowerCase() === 'loan registered';
}

function isLoanRepaidForm(form: string): boolean {
  return form.trim().toLowerCase() === 'loan repaid';
}

function isDirectorJoinedForm(form: string): boolean {
  return form.trim().toLowerCase() === 'director joined';
}

function isDirectorLeftForm(form: string): boolean {
  return form.trim().toLowerCase() === 'director left';
}

/**
 * Normalizes a single raw filing record without mutating or discarding the source object.
 */
function normalizeRecord(raw: unknown, rawIndex: number): NormalizedFiling {
  if (!isRecordObject(raw)) {
    return {
      rawIndex,
      raw: {} as RawFilingRecord,
      id: '',
      form: 'Unknown',
      filed: parseFilingDate(null),
      financialYear: null,
      isValidFinancialYear: false,
      note: null,
      isMarkedRevised: false,
      revenue: null,
      profit: null,
      capitalLakhs: null,
      capitalInrOriginal: null,
      shareholders: null,
      shares: null,
      raisedLakhs: null,
      raisedInrOriginal: null,
      lender: null,
      loanAmountLakhs: null,
      loanAmountInrOriginal: null,
      directorName: null,
      directors: null,
      status: 'invalid',
      duplicateOfRawIndex: null,
      supersededById: null,
      supersededByRawIndex: null,
      hasIdConflict: false,
      recordIssues: [
        `Expected a JSON object for filing record, received ${Array.isArray(raw) ? 'array' : typeof raw}.`,
      ],
    };
  }

  const recordIssues: string[] = [];
  const id = asNonEmptyString(raw.id);
  const form = asNonEmptyString(raw.form);

  if (!id) {
    recordIssues.push('Missing required "id" string.');
  }
  if (!form) {
    recordIssues.push('Missing required "form" string.');
  }

  const filed = parseFilingDate(raw.filed);
  const rawFy = asNonEmptyString(raw.financial_year);
  const parsedFy = rawFy ? parseFinancialYear(rawFy) : null;
  const isValidFinancialYear = rawFy === null || parsedFy !== null;
  if (rawFy !== null && !parsedFy) {
    recordIssues.push(`Invalid financial_year format "${rawFy}". Expected consecutive "YYYY-YY".`);
  }

  const note = asNonEmptyString(raw.note);
  const isMarkedRevised = note !== null && REVISED_NOTE_RE.test(note);

  const revenueResult = buildNormalizedMoneyField(raw.revenue, raw.unit);
  if (revenueResult.error) {
    recordIssues.push(`Revenue: ${revenueResult.error}`);
  }
  const profitResult = buildNormalizedMoneyField(raw.profit, raw.unit);
  if (profitResult.error) {
    recordIssues.push(`Profit: ${profitResult.error}`);
  }

  const capitalInrOriginal = asFiniteNumber(raw.capital_inr);
  const raisedInrOriginal = asFiniteNumber(raw.raised_inr);
  const loanAmountInrOriginal = asFiniteNumber(raw.amount_inr);
  const shareholders = asFiniteNumber(raw.shareholders);
  const shares = asFiniteNumber(raw.shares);
  const lender = asNonEmptyString(raw.lender);
  const directorName = asNonEmptyString(raw.name);

  let directors: string[] | null = null;
  if (Array.isArray(raw.directors)) {
    directors = raw.directors
      .map((entry) => asNonEmptyString(entry))
      .filter((entry): entry is string => entry !== null);
  }

  const isStructurallyInvalid = !id || !form;

  return {
    rawIndex,
    raw,
    id: id ?? '',
    form: form ?? 'Unknown',
    filed,
    financialYear: rawFy,
    isValidFinancialYear,
    note,
    isMarkedRevised,
    revenue: revenueResult.field,
    profit: profitResult.field,
    capitalLakhs:
      capitalInrOriginal !== null ? inrToLakhs(capitalInrOriginal) : null,
    capitalInrOriginal,
    shareholders,
    shares,
    raisedLakhs:
      raisedInrOriginal !== null ? inrToLakhs(raisedInrOriginal) : null,
    raisedInrOriginal,
    lender,
    loanAmountLakhs:
      loanAmountInrOriginal !== null ? inrToLakhs(loanAmountInrOriginal) : null,
    loanAmountInrOriginal,
    directorName,
    directors,
    status: isStructurallyInvalid ? 'invalid' : 'active',
    duplicateOfRawIndex: null,
    supersededById: null,
    supersededByRawIndex: null,
    hasIdConflict: false,
    recordIssues,
  };
}

/**
 * Builds a canonical fingerprint ignoring superficial formatting differences
 * (such as "29/10/2019" vs "2019-10-29" or unit capitalization).
 */
function buildContentFingerprint(filing: NormalizedFiling): string {
  const canonicalUnit =
    filing.revenue?.normalizedUnit ??
    filing.profit?.normalizedUnit ??
    normalizeUnitLabel(filing.raw.unit) ??
    null;

  return JSON.stringify({
    id: filing.id,
    form: filing.form.trim().toLowerCase(),
    filedIso: filing.filed.iso ?? filing.filed.original ?? null,
    financialYear: filing.financialYear,
    unit: canonicalUnit,
    revenue: filing.revenue?.valueInLakhs ?? null,
    profit: filing.profit?.valueInLakhs ?? null,
    note: filing.note,
    capitalInr: filing.capitalInrOriginal,
    shareholders: filing.shareholders,
    shares: filing.shares,
    raisedInr: filing.raisedInrOriginal,
    lender: filing.lender?.toLowerCase() ?? null,
    loanAmountInr: filing.loanAmountInrOriginal,
    directorName: filing.directorName,
    directors: filing.directors,
  });
}

function detectDuplicatesAndConflicts(normalized: NormalizedFiling[]): {
  duplicateGroups: Array<{
    kept: NormalizedFiling;
    duplicates: NormalizedFiling[];
  }>;
  idConflictGroups: Array<{
    id: string;
    records: NormalizedFiling[];
  }>;
} {
  const byId = new Map<string, NormalizedFiling[]>();
  for (const filing of normalized) {
    if (filing.status === 'invalid') {
      continue;
    }
    const existing = byId.get(filing.id);
    if (existing) {
      existing.push(filing);
    } else {
      byId.set(filing.id, [filing]);
    }
  }

  const duplicateGroups: Array<{
    kept: NormalizedFiling;
    duplicates: NormalizedFiling[];
  }> = [];
  const idConflictGroups: Array<{
    id: string;
    records: NormalizedFiling[];
  }> = [];

  for (const [id, group] of byId.entries()) {
    if (group.length < 2) {
      continue;
    }

    const fingerprints = new Set(group.map(buildContentFingerprint));
    if (fingerprints.size === 1) {
      // Exact/effective duplicates: prefer ISO-formatted date, otherwise earliest row.
      const kept =
        group.find((f) => f.filed.isStandardFormat) ?? group[0]!;
      const duplicates = group.filter((f) => f.rawIndex !== kept.rawIndex);
      for (const dup of duplicates) {
        dup.status = 'duplicate';
        dup.duplicateOfRawIndex = kept.rawIndex;
      }
      duplicateGroups.push({ kept, duplicates });
    } else {
      // Same ID with differing data: preserve and flag every row for manual review.
      for (let i = 0; i < group.length; i++) {
        const rec = group[i]!;
        rec.hasIdConflict = true;
        if (i > 0) {
          rec.status = 'conflict';
        }
      }
      idConflictGroups.push({ id, records: group });
    }
  }

  return { duplicateGroups, idConflictGroups };
}

function compareByChronology(a: NormalizedFiling, b: NormalizedFiling): number {
  const aTime = a.filed.timestampMs;
  const bTime = b.filed.timestampMs;
  if (aTime !== null && bTime !== null && aTime !== bTime) {
    return aTime - bTime;
  }
  if (aTime !== null && bTime === null) {
    return -1;
  }
  if (aTime === null && bTime !== null) {
    return 1;
  }
  return a.rawIndex - b.rawIndex;
}

/**
 * Selects the authoritative Accounts filing for a financial year.
 * Priority: explicitly marked Revised/Restated/Amended > latest filing date > latest rawIndex.
 */
function selectAuthoritativeAccounts(
  candidates: NormalizedFiling[],
): {
  selected: NormalizedFiling;
  superseded: NormalizedFiling[];
} {
  const sorted = [...candidates].sort((a, b) => {
    if (a.isMarkedRevised !== b.isMarkedRevised) {
      return a.isMarkedRevised ? 1 : -1;
    }
    return compareByChronology(a, b);
  });

  const selected = sorted[sorted.length - 1]!;
  const superseded = sorted.slice(0, sorted.length - 1);

  for (const old of superseded) {
    old.status = 'superseded';
    old.supersededById = selected.id;
    old.supersededByRawIndex = selected.rawIndex;
  }

  return { selected, superseded };
}

function buildFinancialYears(
  nonDuplicateFilings: NormalizedFiling[],
): {
  financialYears: FinancialYearSummary[];
  yearGapTruncated: boolean;
} {
  const accountsByYear = new Map<string, NormalizedFiling[]>();
  const annualReturnsByYear = new Map<string, NormalizedFiling[]>();
  const relatedByYear = new Map<string, string[]>();
  const startYears = new Set<number>();

  for (const filing of nonDuplicateFilings) {
    if (filing.status === 'invalid' || filing.status === 'conflict') {
      continue;
    }
    const parsedFy = filing.financialYear
      ? parseFinancialYear(filing.financialYear)
      : null;
    if (!parsedFy) {
      continue;
    }
    const fyKey = parsedFy.financialYear;
    startYears.add(parsedFy.startYear);

    if (!relatedByYear.has(fyKey)) {
      relatedByYear.set(fyKey, []);
    }
    relatedByYear.get(fyKey)!.push(filing.id);

    if (isAccountsForm(filing.form)) {
      const list = accountsByYear.get(fyKey) ?? [];
      list.push(filing);
      accountsByYear.set(fyKey, list);
    } else if (isAnnualReturnForm(filing.form)) {
      const list = annualReturnsByYear.get(fyKey) ?? [];
      list.push(filing);
      annualReturnsByYear.set(fyKey, list);
    }
  }

  if (startYears.size === 0) {
    return { financialYears: [], yearGapTruncated: false };
  }

  const sortedStartYears = [...startYears].sort((a, b) => a - b);
  const minYear = sortedStartYears[0]!;
  const maxYear = sortedStartYears[sortedStartYears.length - 1]!;
  const span = maxYear - minYear + 1;
  const yearGapTruncated = span > MAX_YEAR_SPAN;

  const targetYears = yearGapTruncated
    ? sortedStartYears
    : Array.from({ length: span }, (_, idx) => minYear + idx);

  const financialYears: FinancialYearSummary[] = [];

  for (const startYear of targetYears) {
    const fyKey = formatFinancialYear(startYear);
    const endYear = startYear + 1;
    const accountsList = accountsByYear.get(fyKey) ?? [];
    const annualReturns = (annualReturnsByYear.get(fyKey) ?? []).sort(
      compareByChronology,
    );
    const latestAnnualReturn =
      annualReturns.length > 0
        ? annualReturns[annualReturns.length - 1]!
        : null;

    if (accountsList.length === 0) {
      financialYears.push({
        financialYear: fyKey,
        startYear,
        endYear,
        status: 'missing',
        activeFilingId: null,
        activeFilingRawIndex: null,
        filed: null,
        isRevised: false,
        note: null,
        originalUnit: null,
        originalRevenue: null,
        originalProfit: null,
        revenueLakhs: null,
        profitLakhs: null,
        profitMarginPct: null,
        yoyRevenueChangeLakhs: null,
        yoyRevenueChangePct: null,
        yoyProfitChangeLakhs: null,
        supersededFilings: [],
        hasAnnualReturn: latestAnnualReturn !== null,
        annualReturnFilingId: latestAnnualReturn?.id ?? null,
        annualReturnFiled: latestAnnualReturn?.filed ?? null,
        shareholders: latestAnnualReturn?.shareholders ?? null,
        relatedFilingIds: relatedByYear.get(fyKey) ?? [],
        findingIds: [],
      });
      continue;
    }

    const { selected, superseded } = selectAuthoritativeAccounts(accountsList);
    const revenueLakhs = selected.revenue?.valueInLakhs ?? null;
    const profitLakhs = selected.profit?.valueInLakhs ?? null;
    const profitMarginPct =
      revenueLakhs !== null && profitLakhs !== null && revenueLakhs > 0
        ? roundClean((profitLakhs / revenueLakhs) * 100, 2)
        : null;

    const supersededSummaries: SupersededAccountsSummary[] = superseded.map(
      (s) => ({
        rawIndex: s.rawIndex,
        id: s.id,
        filed: s.filed,
        note: s.note,
        revenueLakhs: s.revenue?.valueInLakhs ?? null,
        profitLakhs: s.profit?.valueInLakhs ?? null,
        originalUnit: s.revenue?.originalUnit ?? s.profit?.originalUnit ?? null,
        originalRevenue: s.revenue?.originalValue ?? null,
        originalProfit: s.profit?.originalValue ?? null,
      }),
    );

    financialYears.push({
      financialYear: fyKey,
      startYear,
      endYear,
      status: 'reported',
      activeFilingId: selected.id,
      activeFilingRawIndex: selected.rawIndex,
      filed: selected.filed,
      isRevised: selected.isMarkedRevised,
      note: selected.note,
      originalUnit:
        selected.revenue?.originalUnit ??
        selected.profit?.originalUnit ??
        asNonEmptyString(selected.raw.unit),
      originalRevenue: selected.revenue?.originalValue ?? null,
      originalProfit: selected.profit?.originalValue ?? null,
      revenueLakhs,
      profitLakhs,
      profitMarginPct,
      yoyRevenueChangeLakhs: null,
      yoyRevenueChangePct: null,
      yoyProfitChangeLakhs: null,
      supersededFilings: supersededSummaries,
      hasAnnualReturn: latestAnnualReturn !== null,
      annualReturnFilingId: latestAnnualReturn?.id ?? null,
      annualReturnFiled: latestAnnualReturn?.filed ?? null,
      shareholders: latestAnnualReturn?.shareholders ?? null,
      relatedFilingIds: relatedByYear.get(fyKey) ?? [],
      findingIds: [],
    });
  }

  // Compute strictly consecutive year-over-year changes only.
  // If the immediately preceding FY is missing, YoY metrics remain null.
  for (let i = 1; i < financialYears.length; i++) {
    const prev = financialYears[i - 1]!;
    const curr = financialYears[i]!;
    if (
      prev.startYear + 1 !== curr.startYear ||
      prev.status !== 'reported' ||
      curr.status !== 'reported'
    ) {
      continue;
    }

    if (prev.revenueLakhs !== null && curr.revenueLakhs !== null) {
      curr.yoyRevenueChangeLakhs = roundClean(
        curr.revenueLakhs - prev.revenueLakhs,
        4,
      );
      if (prev.revenueLakhs > 0) {
        curr.yoyRevenueChangePct = roundClean(
          ((curr.revenueLakhs - prev.revenueLakhs) / prev.revenueLakhs) * 100,
          2,
        );
      }
    }

    if (prev.profitLakhs !== null && curr.profitLakhs !== null) {
      curr.yoyProfitChangeLakhs = roundClean(
        curr.profitLakhs - prev.profitLakhs,
        4,
      );
    }
  }

  return { financialYears, yearGapTruncated };
}

function buildLoans(timelineFilings: NormalizedFiling[]): LoanRecordSummary[] {
  const registeredQueue = new Map<string, NormalizedFiling[]>();
  const loans: LoanRecordSummary[] = [];

  for (const filing of timelineFilings) {
    if (
      !isLoanRegisteredForm(filing.form) ||
      !filing.lender ||
      filing.loanAmountInrOriginal === null
    ) {
      continue;
    }
    const key = `${filing.lender.toLowerCase()}::${filing.loanAmountInrOriginal}`;
    const list = registeredQueue.get(key) ?? [];
    list.push(filing);
    registeredQueue.set(key, list);
  }

  const matchedRegIndices = new Set<number>();

  for (const filing of timelineFilings) {
    if (
      !isLoanRepaidForm(filing.form) ||
      !filing.lender ||
      filing.loanAmountInrOriginal === null
    ) {
      continue;
    }
    const key = `${filing.lender.toLowerCase()}::${filing.loanAmountInrOriginal}`;
    const candidates = registeredQueue.get(key) ?? [];
    const reg = candidates.find((c) => !matchedRegIndices.has(c.rawIndex));

    if (!reg) {
      loans.push({
        lender: filing.lender,
        amountInr: filing.loanAmountInrOriginal,
        amountLakhs: inrToLakhs(filing.loanAmountInrOriginal),
        registeredFilingId: null,
        registeredDate: null,
        repaidFilingId: filing.id,
        repaidDate: filing.filed,
        status: 'unmatched_repayment',
      });
      continue;
    }

    matchedRegIndices.add(reg.rawIndex);

    const isChronologyConflict =
      reg.filed.timestampMs !== null &&
      filing.filed.timestampMs !== null &&
      filing.filed.timestampMs < reg.filed.timestampMs;

    loans.push({
      lender: reg.lender ?? filing.lender,
      amountInr: filing.loanAmountInrOriginal,
      amountLakhs: inrToLakhs(filing.loanAmountInrOriginal),
      registeredFilingId: reg.id,
      registeredDate: reg.filed,
      repaidFilingId: filing.id,
      repaidDate: filing.filed,
      status: isChronologyConflict ? 'conflict' : 'repaid',
    });
  }

  // Remaining open loans (registered with no matching repayment)
  for (const list of registeredQueue.values()) {
    for (const reg of list) {
      if (matchedRegIndices.has(reg.rawIndex) || !reg.lender || reg.loanAmountInrOriginal === null) {
        continue;
      }
      loans.push({
        lender: reg.lender,
        amountInr: reg.loanAmountInrOriginal,
        amountLakhs: inrToLakhs(reg.loanAmountInrOriginal),
        registeredFilingId: reg.id,
        registeredDate: reg.filed,
        repaidFilingId: null,
        repaidDate: null,
        status: 'open',
      });
    }
  }

  return loans;
}

function buildDirectors(timelineFilings: NormalizedFiling[]): {
  directors: DirectorSummary[];
  directorWarnings: Array<{ filing: NormalizedFiling; message: string }>;
} {
  const byName = new Map<string, DirectorSummary>();
  const directorWarnings: Array<{ filing: NormalizedFiling; message: string }> = [];

  for (const filing of timelineFilings) {
    const dateIso = filing.filed.iso;

    if (isIncorporationForm(filing.form) && filing.directors) {
      for (const name of filing.directors) {
        byName.set(name.toLowerCase(), {
          name,
          joinedDate: dateIso,
          leftDate: null,
          isActive: true,
        });
      }
    } else if (isDirectorJoinedForm(filing.form) && filing.directorName) {
      const key = filing.directorName.toLowerCase();
      const existing = byName.get(key);
      if (existing && existing.isActive) {
        directorWarnings.push({
          filing,
          message: `Director "${filing.directorName}" is recorded as joining on ${dateIso ?? filing.filed.original ?? 'unknown'} while already listed as active.`,
        });
      } else {
        byName.set(key, {
          name: filing.directorName,
          joinedDate: dateIso,
          leftDate: null,
          isActive: true,
        });
      }
    } else if (isDirectorLeftForm(filing.form) && filing.directorName) {
      const key = filing.directorName.toLowerCase();
      const existing = byName.get(key);
      if (!existing || !existing.isActive) {
        directorWarnings.push({
          filing,
          message: `Director "${filing.directorName}" is recorded as leaving on ${dateIso ?? filing.filed.original ?? 'unknown'}, but was not active in prior filings.`,
        });
        byName.set(key, {
          name: filing.directorName,
          joinedDate: existing?.joinedDate ?? null,
          leftDate: dateIso,
          isActive: false,
        });
      } else {
        existing.leftDate = dateIso;
        existing.isActive = false;
      }
    }
  }

  return { directors: [...byName.values()], directorWarnings };
}

function buildCapitalSummary(
  timelineFilings: NormalizedFiling[],
  financialYears: FinancialYearSummary[],
): CapitalSummary {
  let initialCapitalInr: number | null = null;
  let totalAllottedRaisedInr = 0;
  let totalSharesAllotted = 0;

  for (const filing of timelineFilings) {
    if (isIncorporationForm(filing.form) && filing.capitalInrOriginal !== null) {
      initialCapitalInr = filing.capitalInrOriginal;
    } else if (isShareAllotmentForm(filing.form)) {
      if (filing.raisedInrOriginal !== null) {
        totalAllottedRaisedInr += filing.raisedInrOriginal;
      }
      if (filing.shares !== null) {
        totalSharesAllotted += filing.shares;
      }
    }
  }

  const initialCapitalLakhs =
    initialCapitalInr !== null ? inrToLakhs(initialCapitalInr) : null;
  const totalAllottedRaisedLakhs = inrToLakhs(totalAllottedRaisedInr);
  const totalReportedCapitalAndRaisedLakhs = roundClean(
    (initialCapitalLakhs ?? 0) + totalAllottedRaisedLakhs,
  );

  const yearsWithShareholders = financialYears.filter(
    (fy) => fy.shareholders !== null,
  );
  const latestShYear =
    yearsWithShareholders.length > 0
      ? yearsWithShareholders[yearsWithShareholders.length - 1]!
      : null;

  return {
    initialCapitalLakhs,
    initialCapitalInr,
    totalAllottedRaisedLakhs,
    totalAllottedRaisedInr,
    totalSharesAllotted,
    totalReportedCapitalAndRaisedLakhs,
    latestReportedShareholders: latestShYear?.shareholders ?? null,
    latestShareholdersYear: latestShYear?.financialYear ?? null,
  };
}

function createEmptyResult(inputError: string): ProcessedFilingsResult {
  return {
    ok: false,
    inputError,
    companyName: null,
    sourceNote: null,
    rawFilings: [],
    normalizedFilings: [],
    timelineFilings: [],
    financialYears: [],
    findings: [
      {
        id: 'DQ-001',
        category: 'input_validation',
        severity: 'critical',
        title: 'Input could not be processed',
        explanation: inputError,
        affectedFilingIds: [],
        affectedRawIndices: [],
        affectedYears: [],
        handlingDecision:
          'Stopped processing cleanly without rendering fabricated or partial company figures.',
        requiresManualReview: true,
      },
    ],
    loans: [],
    directors: [],
    capital: {
      initialCapitalLakhs: null,
      initialCapitalInr: null,
      totalAllottedRaisedLakhs: 0,
      totalAllottedRaisedInr: 0,
      totalSharesAllotted: 0,
      totalReportedCapitalAndRaisedLakhs: 0,
      latestReportedShareholders: null,
      latestShareholdersYear: null,
    },
    summary: {
      companyName: '',
      sourceNote: null,
      incorporationDate: null,
      totalRawRecords: 0,
      totalUniqueRecords: 0,
      duplicateRecordCount: 0,
      supersededRecordCount: 0,
      conflictRecordCount: 0,
      invalidRecordCount: 0,
      expectedFinancialYearCount: 0,
      reportedFinancialYearCount: 0,
      missingFinancialYearCount: 0,
      missingFinancialYears: [],
      missingAnnualReturnYears: [],
      firstFinancialYear: null,
      lastFinancialYear: null,
      latestReportedYear: null,
      bestRevenueYear: null,
      bestProfitYear: null,
      worstProfitYear: null,
      lossYears: [],
      activeDirectors: [],
      findingCounts: { critical: 1, warning: 0, info: 0, total: 1 },
    },
  };
}

/**
 * Main entry point: parses (if given a JSON string), validates, normalizes,
 * deduplicates, resolves revisions, fills explicit missing financial years,
 * and emits structured data-quality findings.
 */
export function processFilings(input: unknown): ProcessedFilingsResult {
  const validation = validatePayload(input);
  if (!validation.ok) {
    return createEmptyResult(validation.error);
  }

  const rawFilings = validation.filings;
  const normalizedFilings = rawFilings.map((record, index) =>
    normalizeRecord(record, index),
  );

  const { duplicateGroups, idConflictGroups } =
    detectDuplicatesAndConflicts(normalizedFilings);

  const nonDuplicateFilings = normalizedFilings.filter(
    (f) => f.status !== 'duplicate' && f.status !== 'invalid',
  );

  const { financialYears, yearGapTruncated } =
    buildFinancialYears(nonDuplicateFilings);

  const timelineFilings = nonDuplicateFilings
    .filter((f) => f.status !== 'conflict')
    .sort(compareByChronology);

  const activeEvents = timelineFilings.filter((f) => f.status === 'active');
  const loans = buildLoans(activeEvents);
  const { directors, directorWarnings } = buildDirectors(activeEvents);
  const capital = buildCapitalSummary(activeEvents, financialYears);

  const findings = runQualityChecks({
    normalizedFilings,
    financialYears,
    loans,
    yearGapTruncated,
    validationWarnings: validation.warnings,
    directorWarnings,
    duplicateGroups,
    idConflictGroups,
  });

  // Cross-link finding IDs back onto each affected FinancialYearSummary
  const fyMap = new Map(financialYears.map((fy) => [fy.financialYear, fy]));
  for (const finding of findings) {
    for (const year of finding.affectedYears) {
      fyMap.get(year)?.findingIds.push(finding.id);
    }
  }

  const reportedYears = financialYears.filter((fy) => fy.status === 'reported');
  const missingYears = financialYears
    .filter((fy) => fy.status === 'missing')
    .map((fy) => fy.financialYear);
  const missingAnnualReturnYears = financialYears
    .filter((fy) => !fy.hasAnnualReturn)
    .map((fy) => fy.financialYear);

  const withRevenue = reportedYears.filter((fy) => fy.revenueLakhs !== null);
  const withProfit = reportedYears.filter((fy) => fy.profitLakhs !== null);

  const bestRevenueYear =
    withRevenue.length > 0
      ? withRevenue.reduce((best, curr) =>
          curr.revenueLakhs! > best.revenueLakhs! ? curr : best,
        )
      : null;

  const bestProfitYear =
    withProfit.length > 0
      ? withProfit.reduce((best, curr) =>
          curr.profitLakhs! > best.profitLakhs! ? curr : best,
        )
      : null;

  const worstProfitYear =
    withProfit.length > 0
      ? withProfit.reduce((worst, curr) =>
          curr.profitLakhs! < worst.profitLakhs! ? curr : worst,
        )
      : null;

  const incorporationFiling = timelineFilings.find((f) =>
    isIncorporationForm(f.form),
  );

  const findingCounts = {
    critical: findings.filter((f) => f.severity === 'critical').length,
    warning: findings.filter((f) => f.severity === 'warning').length,
    info: findings.filter((f) => f.severity === 'info').length,
    total: findings.length,
  };

  const summary: HeadlineSummary = {
    companyName: validation.companyName,
    sourceNote: validation.sourceNote,
    incorporationDate: incorporationFiling?.filed.iso ?? null,
    totalRawRecords: rawFilings.length,
    totalUniqueRecords: normalizedFilings.filter(
      (f) => f.status !== 'duplicate' && f.status !== 'invalid',
    ).length,
    duplicateRecordCount: normalizedFilings.filter(
      (f) => f.status === 'duplicate',
    ).length,
    supersededRecordCount: normalizedFilings.filter(
      (f) => f.status === 'superseded',
    ).length,
    conflictRecordCount: normalizedFilings.filter(
      (f) => f.status === 'conflict',
    ).length,
    invalidRecordCount: normalizedFilings.filter((f) => f.status === 'invalid')
      .length,
    expectedFinancialYearCount: financialYears.length,
    reportedFinancialYearCount: reportedYears.length,
    missingFinancialYearCount: missingYears.length,
    missingFinancialYears: missingYears,
    missingAnnualReturnYears,
    firstFinancialYear: financialYears[0]?.financialYear ?? null,
    lastFinancialYear:
      financialYears[financialYears.length - 1]?.financialYear ?? null,
    latestReportedYear:
      reportedYears.length > 0 ? reportedYears[reportedYears.length - 1]! : null,
    bestRevenueYear,
    bestProfitYear,
    worstProfitYear,
    lossYears: withProfit
      .filter((fy) => fy.profitLakhs! < 0)
      .map((fy) => fy.financialYear),
    activeDirectors: directors.filter((d) => d.isActive).map((d) => d.name),
    findingCounts,
  };

  return {
    ok: true,
    inputError: null,
    companyName: validation.companyName,
    sourceNote: validation.sourceNote,
    rawFilings,
    normalizedFilings,
    timelineFilings,
    financialYears,
    findings,
    loans,
    directors,
    capital,
    summary,
  };
}
