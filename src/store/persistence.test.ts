import { describe, expect, it } from 'vitest';
import { createDemoState } from './demoData';
import { parseImportedBackup, sanitizeState } from './persistence';

describe('persistence sanitization and import', () => {
  it('sanitizes negative, NaN, and missing values safely', () => {
    const result = sanitizeState({
      income: {
        monthlyNetSalary: -500,
        annualThr: 'invalid',
        thrPayoutMonth: 99,
        thrMarriageSplitPct: 250,
      },
      workdayFood: {
        pricePerMeal: -10,
        mealsPerDay: 50,
      },
      savings: {
        emergencyFund: Number.NaN,
        startMonth: 'bad-month',
      },
    });

    expect(result.income.monthlyNetSalary).toBe(0);
    expect(result.income.annualThr).toBe(0);
    expect(result.income.thrPayoutMonth).toBe(12);
    expect(result.income.thrMarriageSplitPct).toBe(100);
    expect(result.workdayFood.pricePerMeal).toBe(0);
    expect(result.workdayFood.mealsPerDay).toBe(10);
    expect(result.savings.emergencyFund).toBe(0);
    expect(result.savings.startMonth).toBe('2026-11');
  });

  it('rejects invalid JSON or unrelated backup shapes', () => {
    expect(parseImportedBackup('{broken').ok).toBe(false);
    expect(parseImportedBackup('{"foo":1}').ok).toBe(false);
    expect(parseImportedBackup('[]').ok).toBe(false);
  });

  it('round-trips a valid exported backup JSON', () => {
    const demo = createDemoState();
    const json = JSON.stringify(demo);
    const parsed = parseImportedBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.state.income.monthlyNetSalary).toBe(10_500_000);
      expect(parsed.state.expenses).toHaveLength(8);
    }
  });
});
