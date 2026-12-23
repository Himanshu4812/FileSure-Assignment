import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  inrToLakhs,
  parseFilingDate,
  parseFinancialYear,
  processFilings,
  toLakhs,
} from '../src/lib/index.js';

const filingsJsonText = readFileSync(resolve(process.cwd(), 'filings.json'), 'utf-8');

describe('dateUtils', () => {
  it('parses ISO and DD/MM/YYYY dates while preserving originals', () => {
    const iso = parseFilingDate('2019-10-29');
    assert.equal(iso.isValid, true);
    assert.equal(iso.iso, '2019-10-29');
    assert.equal(iso.format, 'iso');
    assert.equal(iso.isStandardFormat, true);
    assert.equal(iso.original, '2019-10-29');

    const dmy = parseFilingDate('29/10/2019');
    assert.equal(dmy.isValid, true);
    assert.equal(dmy.iso, '2019-10-29');
    assert.equal(dmy.format, 'dd/mm/yyyy');
    assert.equal(dmy.isStandardFormat, false);
    assert.equal(dmy.isPotentiallyAmbiguous, false);
    assert.equal(dmy.original, '29/10/2019');
  });

  it('flags ambiguous DD/MM/YYYY dates when both day and month are <= 12', () => {
    const dmy = parseFilingDate('04/07/2021');
    assert.equal(dmy.isValid, true);
    assert.equal(dmy.iso, '2021-07-04');
    assert.equal(dmy.isPotentiallyAmbiguous, true);
  });

  it('rejects impossible calendar dates', () => {
    const bad = parseFilingDate('2023-02-30');
    assert.equal(bad.isValid, false);
    assert.equal(bad.iso, null);
    assert.equal(bad.format, 'invalid');
  });

  it('validates consecutive Indian financial years including century rollover', () => {
    assert.deepEqual(parseFinancialYear('2016-17'), {
      financialYear: '2016-17',
      startYear: 2016,
      endYear: 2017,
    });
    assert.deepEqual(parseFinancialYear('1999-00'), {
      financialYear: '1999-00',
      startYear: 1999,
      endYear: 2000,
    });
    assert.equal(parseFinancialYear('2016-18'), null);
    assert.equal(parseFinancialYear('FY16'), null);
  });
});

describe('moneyUtils', () => {
  it('converts rupees, lakhs, and crores to ₹ lakh accurately', () => {
    assert.equal(toLakhs(1_840_000, 'rupees'), 18.4);
    assert.equal(toLakhs(-310_000, 'rupees'), -3.1);
    assert.equal(toLakhs(96.4, 'lakhs'), 96.4);
    assert.equal(toLakhs(6.38, 'crores'), 638);
    assert.equal(toLakhs(0.54, 'crores'), 54);
    assert.equal(inrToLakhs(12_000_000), 120);
  });
});

describe('processFilings on actual filings.json', () => {
  const result = processFilings(filingsJsonText);

  it('preserves all 19 raw records untouched', () => {
    assert.equal(result.ok, true);
    assert.equal(result.companyName, 'Tarangini Packaging Private Limited');
    assert.equal(result.rawFilings.length, 19);
    assert.equal(result.normalizedFilings.length, 19);
    assert.equal(result.summary.totalRawRecords, 19);
    assert.equal(result.summary.totalUniqueRecords, 18);
    assert.equal(result.summary.duplicateRecordCount, 1);
  });

  it('normalizes every reported financial year accurately without silently altering S1239', () => {
    const byFy = new Map(result.financialYears.map((fy) => [fy.financialYear, fy]));

    assert.equal(result.financialYears.length, 9);

    assert.equal(byFy.get('2016-17')?.revenueLakhs, 18.4);
    assert.equal(byFy.get('2016-17')?.profitLakhs, -3.1);
    assert.equal(byFy.get('2016-17')?.originalUnit, 'rupees');

    assert.equal(byFy.get('2017-18')?.revenueLakhs, 96.4);
    assert.equal(byFy.get('2017-18')?.profitLakhs, 4.1);

    assert.equal(byFy.get('2018-19')?.revenueLakhs, 214.7);
    assert.equal(byFy.get('2018-19')?.profitLakhs, 18.2);
    assert.equal(byFy.get('2018-19')?.filed?.iso, '2019-10-29');

    assert.equal(byFy.get('2019-20')?.revenueLakhs, 198.3);
    assert.equal(byFy.get('2019-20')?.profitLakhs, -22.6);

    // Explicitly missing year: no invented values
    assert.equal(byFy.get('2020-21')?.status, 'missing');
    assert.equal(byFy.get('2020-21')?.revenueLakhs, null);
    assert.equal(byFy.get('2020-21')?.profitLakhs, null);

    // Revised filing selected; YoY left null because 2020-21 is missing
    assert.equal(byFy.get('2021-22')?.activeFilingId, 'S1171');
    assert.equal(byFy.get('2021-22')?.isRevised, true);
    assert.equal(byFy.get('2021-22')?.revenueLakhs, 412.9);
    assert.equal(byFy.get('2021-22')?.profitLakhs, 29.8);
    assert.equal(byFy.get('2021-22')?.yoyRevenueChangePct, null);
    assert.equal(byFy.get('2021-22')?.supersededFilings.length, 1);
    assert.equal(byFy.get('2021-22')?.supersededFilings[0]?.id, 'S1166');
    assert.equal(byFy.get('2021-22')?.supersededFilings[0]?.revenueLakhs, 402.9);

    assert.equal(byFy.get('2022-23')?.revenueLakhs, 638);
    assert.equal(byFy.get('2022-23')?.profitLakhs, 54);
    assert.equal(byFy.get('2022-23')?.originalUnit, 'crores');

    // MUST NOT silently multiply 8.91 / 0.77 by 100
    assert.equal(byFy.get('2023-24')?.revenueLakhs, 8.91);
    assert.equal(byFy.get('2023-24')?.profitLakhs, 0.77);
    assert.equal(byFy.get('2023-24')?.originalUnit, 'lakhs');

    assert.equal(byFy.get('2024-25')?.revenueLakhs, 1124.6);
    assert.equal(byFy.get('2024-25')?.profitLakhs, 102.3);
  });

  it('detects duplicate S1081 and non-standard date format while keeping both raw rows', () => {
    const s1081Rows = result.normalizedFilings.filter((f) => f.id === 'S1081');
    assert.equal(s1081Rows.length, 2);
    assert.equal(s1081Rows.filter((f) => f.status === 'duplicate').length, 1);
    assert.equal(s1081Rows.filter((f) => f.status === 'active').length, 1);
    assert.equal(
      s1081Rows.some((f) => f.filed.original === '29/10/2019' && f.filed.iso === '2019-10-29'),
      true,
    );

    assert.equal(
      result.findings.some((f) => f.category === 'duplicate' && f.affectedFilingIds.includes('S1081')),
      true,
    );
    assert.equal(
      result.findings.some((f) => f.category === 'date_format' && f.affectedFilingIds.includes('S1081')),
      true,
    );
  });

  it('detects S1239 extreme movement, S1190 loan chronology conflict, missing year, and missing returns', () => {
    const anomaly = result.findings.find(
      (f) => f.category === 'financial_anomaly' && f.affectedFilingIds.includes('S1239'),
    );
    assert.ok(anomaly);
    assert.equal(anomaly.severity, 'critical');
    assert.equal(anomaly.requiresManualReview, true);

    const loanConflict = result.findings.find((f) => f.category === 'chronology_conflict');
    assert.ok(loanConflict);
    assert.equal(loanConflict.severity, 'critical');
    assert.deepEqual(loanConflict.affectedFilingIds, ['S1102', 'S1190']);
    assert.equal(result.loans[0]?.status, 'conflict');

    const missingYear = result.findings.find((f) => f.category === 'missing_year');
    assert.ok(missingYear);
    assert.deepEqual(missingYear.affectedYears, ['2020-21']);

    const missingAr = result.findings.find((f) => f.category === 'missing_annual_return');
    assert.ok(missingAr);
    assert.deepEqual(missingAr.affectedYears, [
      '2018-19',
      '2019-20',
      '2020-21',
      '2021-22',
      '2023-24',
      '2024-25',
    ]);
  });

  it('tracks directors and capital accurately', () => {
    assert.deepEqual(result.summary.activeDirectors, ['Meera Joshi', 'Farah Khan']);
    assert.equal(result.directors.find((d) => d.name === 'Arvind Rao')?.isActive, false);
    assert.equal(result.capital.initialCapitalLakhs, 1);
    assert.equal(result.capital.totalAllottedRaisedLakhs, 45);
    assert.equal(result.capital.totalSharesAllotted, 15000);
    assert.equal(result.capital.totalReportedCapitalAndRaisedLakhs, 46);
  });
});

describe('edge cases', () => {
  it('handles empty string, malformed JSON, and wrong root shape gracefully', () => {
    assert.equal(processFilings('').ok, false);
    assert.equal(processFilings('{bad json').ok, false);
    assert.equal(processFilings([]).ok, false);
    assert.equal(processFilings({ company: 'No Filings Key' }).ok, false);
  });

  it('handles empty filings array cleanly', () => {
    const empty = processFilings({ company: 'Empty Co', filings: [] });
    assert.equal(empty.ok, true);
    assert.equal(empty.financialYears.length, 0);
    assert.equal(empty.rawFilings.length, 0);
  });

  it('flags conflicting records sharing the same ID instead of dropping silently', () => {
    const conflict = processFilings({
      company: 'Conflict Co',
      filings: [
        { id: 'F1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 100, profit: 10 },
        { id: 'F1', form: 'Accounts', filed: '2023-10-01', financial_year: '2022-23', unit: 'lakhs', revenue: 250, profit: 40 },
      ],
    });
    assert.equal(conflict.ok, true);
    assert.equal(conflict.summary.conflictRecordCount, 1);
    assert.equal(
      conflict.findings.some((f) => f.category === 'duplicate' && f.severity === 'critical'),
      true,
    );
  });

  it('handles very long datasets without crashing', () => {
    const filings = Array.from({ length: 500 }, (_, i) => ({
      id: `B${1000 + i}`,
      form: 'Share allotment',
      filed: '2023-05-01',
      financial_year: null,
      shares: 10,
      raised_inr: 1000,
    }));
    const res = processFilings({ company: 'Bulk Co', filings });
    assert.equal(res.ok, true);
    assert.equal(res.rawFilings.length, 500);
    assert.equal(res.capital.totalSharesAllotted, 5000);
    assert.equal(res.capital.totalAllottedRaisedLakhs, 5);
  });

  it('caps extreme financial year gaps instead of allocating thousands of rows', () => {
    const res = processFilings({
      company: 'Wide Span Co',
      filings: [
        { id: 'W1', form: 'Accounts', filed: '1901-10-01', financial_year: '1900-01', unit: 'lakhs', revenue: 10, profit: 1 },
        { id: 'W2', form: 'Accounts', filed: '2051-10-01', financial_year: '2050-51', unit: 'lakhs', revenue: 20, profit: 2 },
      ],
    });
    assert.equal(res.ok, true);
    assert.equal(res.financialYears.length, 2);
    assert.equal(
      res.findings.some((f) => f.title.includes('gap expansion capped')),
      true,
    );
  });
});

