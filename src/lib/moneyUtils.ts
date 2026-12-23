import type { NormalizedMoneyField, NormalizedUnit } from './types.js';

const UNIT_ALIASES: Record<string, NormalizedUnit> = {
  rupee: 'rupees',
  rupees: 'rupees',
  inr: 'rupees',
  rs: 'rupees',
  'rs.': 'rupees',
  lakh: 'lakhs',
  lakhs: 'lakhs',
  lac: 'lakhs',
  lacs: 'lakhs',
  crore: 'crores',
  crores: 'crores',
  cr: 'crores',
};

const TO_LAKHS_MULTIPLIER: Record<NormalizedUnit, number> = {
  rupees: 0.00001, // 1 / 100,000
  lakhs: 1,
  crores: 100,
};

/** Rounds to 6 decimal places to eliminate binary floating-point artifacts while keeping ₹0.10 precision. */
export function roundClean(value: number, decimals = 6): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function normalizeUnitLabel(rawUnit: unknown): NormalizedUnit | null {
  if (typeof rawUnit !== 'string') {
    return null;
  }
  const key = rawUnit.trim().toLowerCase();
  return UNIT_ALIASES[key] ?? null;
}

export function toLakhs(value: number, unit: NormalizedUnit): number {
  return roundClean(value * TO_LAKHS_MULTIPLIER[unit]);
}

export function inrToLakhs(inrValue: number): number {
  return toLakhs(inrValue, 'rupees');
}

export function buildNormalizedMoneyField(
  rawValue: unknown,
  rawUnit: unknown,
): { field: NormalizedMoneyField | null; error?: string } {
  if (rawValue === null || rawValue === undefined) {
    return { field: null };
  }
  if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
    return {
      field: null,
      error: `Expected a finite number, received ${JSON.stringify(rawValue)}.`,
    };
  }
  if (typeof rawUnit !== 'string' || rawUnit.trim().length === 0) {
    return {
      field: null,
      error: `Missing monetary unit for reported value ${rawValue}.`,
    };
  }
  const normalizedUnit = normalizeUnitLabel(rawUnit);
  if (!normalizedUnit) {
    return {
      field: null,
      error: `Unrecognized monetary unit "${rawUnit}" for reported value ${rawValue}.`,
    };
  }
  return {
    field: {
      originalValue: rawValue,
      originalUnit: rawUnit,
      normalizedUnit,
      valueInLakhs: toLakhs(rawValue, normalizedUnit),
    },
  };
}

export function formatLakhs(value: number | null): string {
  if (value === null) {
    return 'N/A';
  }
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}₹${abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}L`;
}

export function formatInrCompact(inrValue: number): string {
  const lakhs = inrToLakhs(inrValue);
  if (Math.abs(lakhs) >= 100) {
    const crores = roundClean(lakhs / 100, 2);
    return `₹${crores.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Cr`;
  }
  return formatLakhs(lakhs);
}

