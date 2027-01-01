import { describe, expect, it } from 'vitest';
import {
  buildCsvContent,
  formatIDR,
  formatMonthLabel,
  formatPercent,
  parseIDRInput,
} from './currency';

describe('formatIDR', () => {
  it('formats Indonesian Rupiah with dot separators', () => {
    expect(formatIDR(0)).toBe('Rp 0');
    expect(formatIDR(10_500_000)).toBe('Rp 10.500.000');
    expect(formatIDR(-1_250_000)).toBe('-Rp 1.250.000');
    expect(formatIDR(4_900_000, { signed: true })).toBe('+Rp 4.900.000');
    expect(formatIDR(0, { signed: true })).toBe('Rp 0');
  });

  it('guards NaN and Infinity', () => {
    expect(formatIDR(Number.NaN)).toBe('Rp 0');
    expect(formatIDR(Number.POSITIVE_INFINITY)).toBe('Rp 0');
  });

  it('formats compact Indonesian notation for chart ticks', () => {
    expect(formatIDR(60_000_000, { compact: true })).toBe('Rp 60 jt');
    expect(formatIDR(1_500_000, { compact: true })).toBe('Rp 1,5 jt');
    expect(formatIDR(500_000, { compact: true })).toBe('Rp 500 rb');
    expect(formatIDR(1_200_000_000, { compact: true })).toBe('Rp 1,2 M');
  });
});

describe('parseIDRInput', () => {
  it('parses formatted strings and strips non-digits safely', () => {
    expect(parseIDRInput('Rp 10.500.000')).toBe(10_500_000);
    expect(parseIDRInput('')).toBe(0);
    expect(parseIDRInput('-5000')).toBe(5000);
    expect(parseIDRInput('abc')).toBe(0);
  });
});

describe('formatPercent and formatMonthLabel', () => {
  it('guards non-finite percentages and formats months', () => {
    expect(formatPercent(46.666)).toBe('46.7%');
    expect(formatPercent(Number.NaN)).toBe('0.0%');
    expect(formatMonthLabel('2028-01')).toBe('Jan 2028');
    expect(formatMonthLabel('2028-01', 'long')).toBe('January 2028');
    expect(formatMonthLabel('bad')).toBe('—');
  });
});

describe('buildCsvContent', () => {
  it('quotes commas, quotes, and newlines per RFC 4180 with UTF-8 BOM', () => {
    const csv = buildCsvContent(
      ['Name', 'Note', 'Amount'],
      [['Ring, "Gold"', 'line1\nline2', 8_200_000]],
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"Ring, ""Gold"""');
    expect(csv).toContain('"line1\nline2"');
    expect(csv).toContain('8200000');
  });
});
