import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatLakhs, processFilings } from '../src/lib/index.js';

const filingsPath = resolve(process.cwd(), 'filings.json');
const rawText = readFileSync(filingsPath, 'utf-8');
const result = processFilings(rawText);

if (!result.ok) {
  console.error('FAILED:', result.inputError);
  process.exit(1);
}

console.log('=== COMPANY SUMMARY ===');
console.log({
  company: result.companyName,
  sourceNote: result.sourceNote,
  incorporationDate: result.summary.incorporationDate,
  rawRecords: result.summary.totalRawRecords,
  uniqueRecords: result.summary.totalUniqueRecords,
  duplicates: result.summary.duplicateRecordCount,
  superseded: result.summary.supersededRecordCount,
  conflicts: result.summary.conflictRecordCount,
  invalid: result.summary.invalidRecordCount,
  expectedFYs: result.summary.expectedFinancialYearCount,
  reportedFYs: result.summary.reportedFinancialYearCount,
  missingFYs: result.summary.missingFinancialYears,
  missingAnnualReturns: result.summary.missingAnnualReturnYears,
  activeDirectors: result.summary.activeDirectors,
  findingCounts: result.summary.findingCounts,
});

console.log('\n=== NORMALIZED FINANCIAL YEARS (₹ LAKH) ===');
console.table(
  result.financialYears.map((fy) => ({
    FY: fy.financialYear,
    Status: fy.status,
    ID: fy.activeFilingId ?? '-',
    Filed: fy.filed?.iso ?? '-',
    Revised: fy.isRevised ? 'YES' : '-',
    OrigUnit: fy.originalUnit ?? '-',
    OrigRev: fy.originalRevenue ?? '-',
    RevLakhs: fy.revenueLakhs !== null ? formatLakhs(fy.revenueLakhs) : 'MISSING',
    OrigProfit: fy.originalProfit ?? '-',
    ProfitLakhs: fy.profitLakhs !== null ? formatLakhs(fy.profitLakhs) : 'MISSING',
    MarginPct: fy.profitMarginPct !== null ? `${fy.profitMarginPct}%` : '-',
    YoYRevPct:
      fy.yoyRevenueChangePct !== null
        ? `${fy.yoyRevenueChangePct >= 0 ? '+' : ''}${fy.yoyRevenueChangePct}%`
        : '-',
    AnnualReturn: fy.hasAnnualReturn ? `${fy.annualReturnFilingId} (${fy.shareholders} sh)` : 'MISSING',
    Superseded: fy.supersededFilings.map((s) => s.id).join(', ') || '-',
    Findings: fy.findingIds.join(', ') || '-',
  })),
);

console.log('\n=== LOANS ===');
console.table(
  result.loans.map((loan) => ({
    Lender: loan.lender,
    AmountLakhs: formatLakhs(loan.amountLakhs),
    RegID: loan.registeredFilingId ?? '-',
    RegDate: loan.registeredDate?.original ?? '-',
    RepaidID: loan.repaidFilingId ?? '-',
    RepaidDate: loan.repaidDate?.original ?? '-',
    Status: loan.status,
  })),
);

console.log('\n=== DIRECTORS ===');
console.table(result.directors);

console.log('\n=== CAPITAL ===');
console.log(result.capital);

console.log('\n=== DATA QUALITY FINDINGS ===');
for (const f of result.findings) {
  console.log(
    `[${f.id}] ${f.severity.toUpperCase()} (${f.category}) — ${f.title}` +
      `\n  Affected IDs: ${f.affectedFilingIds.join(', ') || 'none'} | Years: ${f.affectedYears.join(', ') || 'none'} | Manual review: ${f.requiresManualReview}` +
      `\n  Why: ${f.explanation}` +
      `\n  Handling: ${f.handlingDecision}\n`,
  );
}

