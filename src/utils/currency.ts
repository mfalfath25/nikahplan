import { MONTH_NAMES_LONG, MONTH_NAMES_SHORT } from '../types';

const MAX_MONETARY_AMOUNT = 1e12;

export function clampNumber(
  value: unknown,
  min = -Number.MAX_SAFE_INTEGER,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.min(max, Math.max(min, num));
}

export function safeNonNegative(value: unknown, max = MAX_MONETARY_AMOUNT): number {
  return Math.round(clampNumber(value, 0, max));
}

function addDotSeparators(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatIDR(
  amount: number,
  opts?: { signed?: boolean; compact?: boolean },
): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const negative = safe < 0;
  const abs = Math.abs(safe);

  const prefix = negative ? '-Rp ' : opts?.signed && safe > 0 ? '+Rp ' : 'Rp ';

  if (opts?.compact) {
    if (abs >= 1_000_000_000) {
      const val = abs / 1_000_000_000;
      const str = (Number.isInteger(val) ? val.toFixed(0) : val.toFixed(1).replace(/\.0$/, '')).replace('.', ',');
      return `${prefix}${str} M`;
    }
    if (abs >= 1_000_000) {
      const val = abs / 1_000_000;
      const str = (Number.isInteger(val) ? val.toFixed(0) : val.toFixed(1).replace(/\.0$/, '')).replace('.', ',');
      return `${prefix}${str} jt`;
    }
    if (abs >= 1_000) {
      return `${prefix}${Math.round(abs / 1_000)} rb`;
    }
    return `${prefix}${abs}`;
  }

  return `${prefix}${addDotSeparators(String(abs))}`;
}

export function formatDigitsOnly(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? Math.round(amount) : 0);
  return addDotSeparators(String(safe));
}

export function parseIDRInput(raw: string): number {
  if (!raw) return 0;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number(digits);
  return safeNonNegative(parsed);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function isValidYearMonth(ym: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(ym)) return false;
  const [, m] = ym.split('-').map(Number);
  return m >= 1 && m <= 12;
}

export function formatMonthLabel(ym: string, style: 'short' | 'long' = 'short'): string {
  if (!isValidYearMonth(ym)) return '—';
  const [y, m] = ym.split('-').map(Number);
  const name = style === 'long' ? MONTH_NAMES_LONG[m - 1] : MONTH_NAMES_SHORT[m - 1];
  return `${name} ${y}`;
}

export function formatDateShort(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return '—';
  return `${d} ${MONTH_NAMES_SHORT[m - 1]} ${y}`;
}

export function addMonths(ym: string, delta: number): string {
  const base = isValidYearMonth(ym) ? ym : '2027-01';
  const [y, m] = base.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const nextY = Math.floor(total / 12);
  const nextM = (total % 12 + 12) % 12 + 1;
  return `${String(nextY).padStart(4, '0')}-${String(nextM).padStart(2, '0')}`;
}

export function monthsBetween(fromYm: string, toYm: string): number {
  if (!isValidYearMonth(fromYm) || !isValidYearMonth(toYm)) return 0;
  const [fy, fm] = fromYm.split('-').map(Number);
  const [ty, tm] = toYm.split('-').map(Number);
  return (ty - fy) * 12 + (tm - fm);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: (string | number)[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
): void {
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
