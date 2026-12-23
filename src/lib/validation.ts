import type { RawFilingsPayload, RawFilingRecord } from './types.js';

export type PayloadValidationResult =
  | {
      ok: true;
      companyName: string;
      sourceNote: string | null;
      filings: RawFilingRecord[];
      warnings: string[];
    }
  | {
      ok: false;
      error: string;
    };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Safely parses a raw JSON string into an unknown value without throwing.
 */
export function safeParseJson(
  jsonText: string,
): { ok: true; data: unknown } | { ok: false; error: string } {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return {
      ok: false,
      error: 'Input is empty. Provide a filings JSON object containing a "filings" array.',
    };
  }

  try {
    return { ok: true, data: JSON.parse(jsonText) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Invalid JSON syntax: ${message}` };
  }
}

/**
 * Validates the top-level filings payload structure.
 * Allows empty `filings` arrays so callers can render an explicit empty state.
 */
export function validatePayload(input: unknown): PayloadValidationResult {
  if (input === null || input === undefined) {
    return {
      ok: false,
      error: 'Input is empty. Expected a JSON object with "company" and "filings".',
    };
  }

  if (typeof input === 'string') {
    const parsed = safeParseJson(input);
    if (!parsed.ok) {
      return parsed;
    }
    return validatePayload(parsed.data);
  }

  if (!isPlainObject(input)) {
    const received = Array.isArray(input) ? 'an array' : typeof input;
    return {
      ok: false,
      error: `Invalid root structure: expected a JSON object, received ${received}.`,
    };
  }

  const payload = input as RawFilingsPayload;
  const warnings: string[] = [];

  if (!('filings' in payload) || !Array.isArray(payload.filings)) {
    return {
      ok: false,
      error: 'Invalid payload: missing required "filings" array.',
    };
  }

  let companyName = 'Unnamed Company';
  if (typeof payload.company === 'string' && payload.company.trim().length > 0) {
    companyName = payload.company.trim();
  } else {
    warnings.push(
      'Top-level "company" name is missing or blank; defaulting display label to "Unnamed Company".',
    );
  }

  const sourceNote =
    typeof payload.note === 'string' && payload.note.trim().length > 0
      ? payload.note.trim()
      : null;

  return {
    ok: true,
    companyName,
    sourceNote,
    filings: payload.filings as RawFilingRecord[],
    warnings,
  };
}

export function isRecordObject(value: unknown): value is RawFilingRecord {
  return isPlainObject(value);
}

export function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

