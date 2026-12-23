import type { ParsedDateInfo } from './types.js';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_SLASH_RE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const DMY_DASH_RE = /^(\d{2})-(\d{2})-(\d{4})$/;

const FINANCIAL_YEAR_RE = /^(\d{4})-(\d{2})$/;

function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toTimestampMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day);
}

/**
 * Parses a filing date string while preserving the exact original string.
 * Supports ISO `YYYY-MM-DD` (standard) as well as `DD/MM/YYYY` and `DD-MM-YYYY`.
 * Rejects impossible calendar dates such as `2023-02-30`.
 */
export function parseFilingDate(rawValue: unknown): ParsedDateInfo {
  if (rawValue === null || rawValue === undefined) {
    return {
      original: null,
      iso: null,
      format: 'missing',
      timestampMs: null,
      isValid: false,
      isStandardFormat: false,
      isPotentiallyAmbiguous: false,
      error: 'Date value is missing.',
    };
  }

  if (typeof rawValue !== 'string') {
    return {
      original: String(rawValue),
      iso: null,
      format: 'invalid',
      timestampMs: null,
      isValid: false,
      isStandardFormat: false,
      isPotentiallyAmbiguous: false,
      error: `Expected a date string, received ${typeof rawValue}.`,
    };
  }

  const original = rawValue;
  const trimmed = rawValue.trim();

  if (trimmed.length === 0) {
    return {
      original,
      iso: null,
      format: 'missing',
      timestampMs: null,
      isValid: false,
      isStandardFormat: false,
      isPotentiallyAmbiguous: false,
      error: 'Date string is empty.',
    };
  }

  const isoMatch = ISO_DATE_RE.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (!isRealCalendarDate(year, month, day)) {
      return {
        original,
        iso: null,
        format: 'invalid',
        timestampMs: null,
        isValid: false,
        isStandardFormat: false,
        isPotentiallyAmbiguous: false,
        error: `Invalid calendar date "${original}".`,
      };
    }
    return {
      original,
      iso: toIsoDate(year, month, day),
      format: 'iso',
      timestampMs: toTimestampMs(year, month, day),
      isValid: true,
      isStandardFormat: true,
      isPotentiallyAmbiguous: false,
    };
  }

  const slashMatch = DMY_SLASH_RE.exec(trimmed);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    if (!isRealCalendarDate(year, month, day)) {
      return {
        original,
        iso: null,
        format: 'invalid',
        timestampMs: null,
        isValid: false,
        isStandardFormat: false,
        isPotentiallyAmbiguous: false,
        error: `Invalid DD/MM/YYYY date "${original}".`,
      };
    }
    return {
      original,
      iso: toIsoDate(year, month, day),
      format: 'dd/mm/yyyy',
      timestampMs: toTimestampMs(year, month, day),
      isValid: true,
      isStandardFormat: false,
      isPotentiallyAmbiguous: day <= 12 && month <= 12 && day !== month,
    };
  }

  const dashMatch = DMY_DASH_RE.exec(trimmed);
  if (dashMatch) {
    const day = Number(dashMatch[1]);
    const month = Number(dashMatch[2]);
    const year = Number(dashMatch[3]);
    if (!isRealCalendarDate(year, month, day)) {
      return {
        original,
        iso: null,
        format: 'invalid',
        timestampMs: null,
        isValid: false,
        isStandardFormat: false,
        isPotentiallyAmbiguous: false,
        error: `Invalid DD-MM-YYYY date "${original}".`,
      };
    }
    return {
      original,
      iso: toIsoDate(year, month, day),
      format: 'dd-mm-yyyy',
      timestampMs: toTimestampMs(year, month, day),
      isValid: true,
      isStandardFormat: false,
      isPotentiallyAmbiguous: day <= 12 && month <= 12 && day !== month,
    };
  }

  return {
    original,
    iso: null,
    format: 'invalid',
    timestampMs: null,
    isValid: false,
    isStandardFormat: false,
    isPotentiallyAmbiguous: false,
    error: `Unrecognized date format "${original}".`,
  };
}

/**
 * Validates and parses an Indian financial year string such as "2016-17" or "1999-00".
 * Ensures the two-digit end year equals (startYear + 1) % 100.
 */
export function parseFinancialYear(
  value: unknown,
): { financialYear: string; startYear: number; endYear: number } | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  const match = FINANCIAL_YEAR_RE.exec(trimmed);
  if (!match) {
    return null;
  }
  const startYear = Number(match[1]);
  const endSuffix = Number(match[2]);
  const expectedEndSuffix = (startYear + 1) % 100;
  if (endSuffix !== expectedEndSuffix) {
    return null;
  }
  return {
    financialYear: trimmed,
    startYear,
    endYear: startYear + 1,
  };
}

export function formatFinancialYear(startYear: number): string {
  const endSuffix = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endSuffix}`;
}

/**
 * Returns number of whole days from Indian FY end (31 March of endYear) to `filed`.
 * Negative values indicate a filing dated before FY end.
 */
export function daysAfterFinancialYearEnd(
  financialYear: string,
  filed: ParsedDateInfo,
): number | null {
  const parsedFy = parseFinancialYear(financialYear);
  if (!parsedFy || filed.timestampMs === null) {
    return null;
  }
  const fyEndMs = Date.UTC(parsedFy.endYear, 2, 31); // Month 2 = March
  const msPerDay = 86_400_000;
  return Math.round((filed.timestampMs - fyEndMs) / msPerDay);
}

/**
 * Returns the whole-day difference (a - b), or null if either date is invalid.
 */
export function diffDays(a: ParsedDateInfo, b: ParsedDateInfo): number | null {
  if (a.timestampMs === null || b.timestampMs === null) {
    return null;
  }
  return Math.round((a.timestampMs - b.timestampMs) / 86_400_000);
}

