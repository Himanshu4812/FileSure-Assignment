/**
 * Core TypeScript types for the FileSure filings data-processing layer.
 * Every raw value from the source JSON is preserved alongside normalized outputs.
 */

export type NormalizedUnit = 'rupees' | 'lakhs' | 'crores';

export type DateFormatKind =
  | 'iso'
  | 'dd/mm/yyyy'
  | 'dd-mm-yyyy'
  | 'invalid'
  | 'missing';

export type FindingSeverity = 'critical' | 'warning' | 'info';

export type FindingCategory =
  | 'duplicate'
  | 'date_format'
  | 'unit_consistency'
  | 'revised_filing'
  | 'missing_year'
  | 'missing_annual_return'
  | 'financial_anomaly'
  | 'chronology_conflict'
  | 'director_continuity'
  | 'late_filing'
  | 'invalid_record'
  | 'input_validation'
  | 'unresolved_ambiguity';

export type FilingStatus =
  | 'active'
  | 'duplicate'
  | 'superseded'
  | 'conflict'
  | 'invalid';

export interface RawFilingRecord {
  id?: unknown;
  form?: unknown;
  filed?: unknown;
  financial_year?: unknown;
  unit?: unknown;
  revenue?: unknown;
  profit?: unknown;
  note?: unknown;
  directors?: unknown;
  capital_inr?: unknown;
  shareholders?: unknown;
  shares?: unknown;
  raised_inr?: unknown;
  lender?: unknown;
  amount_inr?: unknown;
  name?: unknown;
  [extraKey: string]: unknown;
}

export interface RawFilingsPayload {
  note?: unknown;
  company?: unknown;
  filings?: unknown;
  [extraKey: string]: unknown;
}

export interface ParsedDateInfo {
  original: string | null;
  iso: string | null;
  format: DateFormatKind;
  timestampMs: number | null;
  isValid: boolean;
  isStandardFormat: boolean;
  /** True for dd/mm/yyyy or dd-mm-yyyy where both day and month are <= 12 and differ. */
  isPotentiallyAmbiguous: boolean;
  error?: string;
}

export interface NormalizedMoneyField {
  originalValue: number;
  originalUnit: string;
  normalizedUnit: NormalizedUnit;
  valueInLakhs: number;
}

export interface NormalizedFiling {
  /** 0-based position in the original `filings` array. */
  rawIndex: number;
  /** Exact untouched copy of the input record. */
  raw: RawFilingRecord;
  id: string;
  form: string;
  filed: ParsedDateInfo;
  financialYear: string | null;
  isValidFinancialYear: boolean;
  note: string | null;
  /** True when the note indicates a revised, restated, or amended filing. */
  isMarkedRevised: boolean;

  /** Financial statement fields (present on Accounts filings). */
  revenue: NormalizedMoneyField | null;
  profit: NormalizedMoneyField | null;

  /** Corporate event fields normalized to ₹ lakh where monetary. */
  capitalLakhs: number | null;
  capitalInrOriginal: number | null;
  shareholders: number | null;
  shares: number | null;
  raisedLakhs: number | null;
  raisedInrOriginal: number | null;
  lender: string | null;
  loanAmountLakhs: number | null;
  loanAmountInrOriginal: number | null;
  directorName: string | null;
  directors: string[] | null;

  /** Processing lifecycle status. Raw record is never deleted regardless of status. */
  status: FilingStatus;
  /** Set when status === 'duplicate'. Points to the canonical kept record's rawIndex. */
  duplicateOfRawIndex: number | null;
  /** Set when status === 'superseded'. Points to the selected filing's id and rawIndex. */
  supersededById: string | null;
  supersededByRawIndex: number | null;
  /** Set when status === 'conflict'. */
  hasIdConflict: boolean;
  /** Validation errors specific to this record. */
  recordIssues: string[];
}

export interface SupersededAccountsSummary {
  rawIndex: number;
  id: string;
  filed: ParsedDateInfo;
  note: string | null;
  revenueLakhs: number | null;
  profitLakhs: number | null;
  originalUnit: string | null;
  originalRevenue: number | null;
  originalProfit: number | null;
}

export interface FinancialYearSummary {
  financialYear: string;
  startYear: number;
  endYear: number;
  status: 'reported' | 'missing';

  /** Authoritative active Accounts filing for this FY, or null when missing. */
  activeFilingId: string | null;
  activeFilingRawIndex: number | null;
  filed: ParsedDateInfo | null;
  isRevised: boolean;
  note: string | null;

  /** Original reported figures (unchanged from JSON). */
  originalUnit: string | null;
  originalRevenue: number | null;
  originalProfit: number | null;

  /** Normalized figures in ₹ lakh (never silently adjusted for suspected anomalies). */
  revenueLakhs: number | null;
  profitLakhs: number | null;
  profitMarginPct: number | null;

  /** Consecutive year-over-year changes (null if prior FY is missing or base <= 0). */
  yoyRevenueChangeLakhs: number | null;
  yoyRevenueChangePct: number | null;
  yoyProfitChangeLakhs: number | null;

  /** Earlier Accounts filings superseded by a revised or later filing. */
  supersededFilings: SupersededAccountsSummary[];

  /** Annual return tracking for this FY. */
  hasAnnualReturn: boolean;
  annualReturnFilingId: string | null;
  annualReturnFiled: ParsedDateInfo | null;
  shareholders: number | null;

  /** IDs of non-duplicate, active filings tied to this FY. */
  relatedFilingIds: string[];
  /** Flags/finding IDs impacting this financial year. */
  findingIds: string[];
}

export interface LoanRecordSummary {
  lender: string;
  amountInr: number;
  amountLakhs: number;
  registeredFilingId: string | null;
  registeredDate: ParsedDateInfo | null;
  repaidFilingId: string | null;
  repaidDate: ParsedDateInfo | null;
  status: 'open' | 'repaid' | 'conflict' | 'unmatched_repayment';
}

export interface DirectorSummary {
  name: string;
  joinedDate: string | null;
  leftDate: string | null;
  isActive: boolean;
}

export interface CapitalSummary {
  initialCapitalLakhs: number | null;
  initialCapitalInr: number | null;
  totalAllottedRaisedLakhs: number;
  totalAllottedRaisedInr: number;
  totalSharesAllotted: number;
  totalReportedCapitalAndRaisedLakhs: number;
  latestReportedShareholders: number | null;
  latestShareholdersYear: string | null;
}

export interface DataQualityFinding {
  id: string;
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  explanation: string;
  affectedFilingIds: string[];
  affectedRawIndices: number[];
  affectedYears: string[];
  /** Clear statement of how the processing layer handled the issue. */
  handlingDecision: string;
  /** True when the issue cannot be definitively resolved from the source JSON alone. */
  requiresManualReview: boolean;
  /** Extra structured facts for UI/inspection without mutating source values. */
  evidence?: Record<string, string | number | boolean | null | string[]>;
}

export interface HeadlineSummary {
  companyName: string;
  sourceNote: string | null;
  incorporationDate: string | null;
  totalRawRecords: number;
  totalUniqueRecords: number;
  duplicateRecordCount: number;
  supersededRecordCount: number;
  conflictRecordCount: number;
  invalidRecordCount: number;
  expectedFinancialYearCount: number;
  reportedFinancialYearCount: number;
  missingFinancialYearCount: number;
  missingFinancialYears: string[];
  missingAnnualReturnYears: string[];
  firstFinancialYear: string | null;
  lastFinancialYear: string | null;
  latestReportedYear: FinancialYearSummary | null;
  bestRevenueYear: FinancialYearSummary | null;
  bestProfitYear: FinancialYearSummary | null;
  worstProfitYear: FinancialYearSummary | null;
  lossYears: string[];
  activeDirectors: string[];
  findingCounts: {
    critical: number;
    warning: number;
    info: number;
    total: number;
  };
}

export interface ProcessedFilingsResult {
  ok: boolean;
  inputError: string | null;
  companyName: string | null;
  sourceNote: string | null;
  /** Exact untouched input records (when input was a valid payload object). */
  rawFilings: RawFilingRecord[];
  /** Every raw record parsed and preserved with its status. */
  normalizedFilings: NormalizedFiling[];
  /** Deduplicated, non-invalid filings sorted chronologically for timeline display. */
  timelineFilings: NormalizedFiling[];
  /** Contiguous FY series from first to last year, with explicit missing years. */
  financialYears: FinancialYearSummary[];
  /** Structured data-quality findings ordered by severity. */
  findings: DataQualityFinding[];
  /** Loan tracking derived from Loan registered / Loan repaid filings. */
  loans: LoanRecordSummary[];
  /** Director roster reconstructed chronologically. */
  directors: DirectorSummary[];
  /** Reported capital and share allotment totals. */
  capital: CapitalSummary;
  /** Pre-computed headline statistics derived solely from the dataset. */
  summary: HeadlineSummary;
}

