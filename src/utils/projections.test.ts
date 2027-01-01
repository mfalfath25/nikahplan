import { describe, expect, it } from 'vitest';
import { createDemoState } from '../store/demoData';
import {
  computeContingency10Pct,
  computeEffectiveYield,
  computeMonthlyBudgetSummary,
  computeRunwayProjection,
  computeStressTest,
  computeWeddingSummary,
  computeWorkdayFood,
} from './projections';

describe('demo defaults reconciliation', () => {
  it('computes exact seeded monthly budget and THR split', () => {
    const state = createDemoState();
    expect(computeWorkdayFood(state.workdayFood)).toBe(1_200_000);

    const budget = computeMonthlyBudgetSummary(state);
    expect(budget.regularMonthlyIncome).toBe(10_500_000);
    expect(budget.totalMonthlyAllocations).toBe(5_600_000);
    expect(budget.monthlySurplus).toBe(4_900_000);
    expect(budget.isOverAllocated).toBe(false);
    expect(budget.regularSavingsRatePct).toBeCloseTo(46.6667, 3);
    expect(budget.thrToMarriageFund).toBe(7_350_000);
    expect(budget.thrToHoliday).toBe(3_150_000);
    expect(budget.annualTotalNetIncome).toBe(136_500_000);
    expect(budget.annualizedMonthlyIncome).toBe(11_375_000);
  });

  it('reconciles seeded wedding expenses and cash still needed', () => {
    const state = createDemoState();
    const runway = computeRunwayProjection(state);
    const wedding = computeWeddingSummary(
      state.expenses,
      state.savings.marriageFundGoal,
      runway.currentActualBalance,
      runway.projectedBalanceAtTarget,
    );

    expect(wedding.totalEstimated).toBe(58_500_000);
    expect(wedding.totalEffective).toBe(59_000_000);
    expect(wedding.totalPaid).toBe(13_200_000);
    expect(wedding.totalRemaining).toBe(45_800_000);
    expect(wedding.goalVariance).toBe(-1_000_000);
    expect(runway.status === 'ahead' || runway.status === 'on_track').toBe(true);
    expect(computeContingency10Pct(state.expenses)).toBe(5_400_000);
  });
});

describe('edge cases', () => {
  it('handles zero salary and over-allocated budget without NaN', () => {
    const state = createDemoState();
    state.income.monthlyNetSalary = 0;
    state.income.annualThr = 0;
    const budget = computeMonthlyBudgetSummary(state);

    expect(budget.isOverAllocated).toBe(true);
    expect(budget.monthlySurplus).toBe(-5_600_000);
    expect(budget.regularSavingsRatePct).toBe(0);
    expect(budget.annualizedSavingsRatePct).toBe(0);

    const runway = computeRunwayProjection(state);
    expect(runway.projectedCompletionMonth).toBeNull();
    expect(runway.status).toBe('behind');
    expect(Number.isFinite(runway.projectedBalanceAtTarget)).toBe(true);
  });

  it('applies 20% deposit tax and flags rates above LPS TBP cap', () => {
    const rdpu = computeEffectiveYield({
      enabled: true,
      instrument: 'rdpu',
      grossAnnualRatePct: 5.0,
      applyDepositTax: false,
      lpsRateCapPct: 4.25,
    });
    expect(rdpu.netRatePct).toBeCloseTo(5.0, 5);
    expect(rdpu.exceedsLpsRate).toBe(false);

    const digibank = computeEffectiveYield({
      enabled: true,
      instrument: 'digital_bank',
      grossAnnualRatePct: 6.0,
      applyDepositTax: true,
      lpsRateCapPct: 4.25,
    });
    expect(digibank.taxRatePct).toBe(20);
    expect(digibank.netRatePct).toBeCloseTo(4.8, 5);
    expect(digibank.exceedsLpsRate).toBe(true);
  });

  it('handles zero post-marriage expense and wedding spillover into emergency fund', () => {
    const state = createDemoState();
    state.stressTest.postMarriageMonthlyExpense = 0;
    const zeroStress = computeStressTest(state, 70_000_000, 45_000_000);
    expect(zeroStress.emergencyRunwayMonths).toBeNull();
    expect(zeroStress.healthLevel).toBe('unset');

    state.stressTest.postMarriageMonthlyExpense = 10_000_000;
    state.savings.emergencyFund = 50_000_000;
    const spillover = computeStressTest(state, 20_000_000, 50_000_000);
    expect(spillover.weddingSpilloverToEmergency).toBe(30_000_000);
    expect(spillover.emergencyRemainingAfterWedding).toBe(20_000_000);
    expect(spillover.emergencyRunwayMonths).toBe(2);
    expect(spillover.healthLevel).toBe('critical');
  });
});
