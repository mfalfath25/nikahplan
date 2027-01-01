import type {
  BudgetCategory,
  BudgetItem,
  NikahPlanState,
  WeddingCategory,
  WeddingExpenseItem,
  WorkdayFoodConfig,
  YieldConfig,
} from '../types';
import {
  addMonths,
  clampNumber,
  formatMonthLabel,
  isValidYearMonth,
  monthsBetween,
  safeNonNegative,
} from './currency';

export const LPS_MAX_COVERAGE = 2_000_000_000; // Rp 2 Miliar per depositor per bank
const MAX_PROJECTION_MONTHS = 120;

export function computeWorkdayFood(cfg: WorkdayFoodConfig): number {
  const price = safeNonNegative(cfg.pricePerMeal, 10_000_000);
  const meals = clampNumber(cfg.mealsPerDay, 0, 10);
  const days = clampNumber(cfg.daysPerWeek, 0, 7);
  const weeks = clampNumber(cfg.weeksPerMonth, 0, 6);
  return Math.round(price * meals * days * weeks);
}

export function resolveBudgetItems(state: NikahPlanState): BudgetItem[] {
  const workdayFoodAmount = computeWorkdayFood(state.workdayFood);
  return state.budgetItems.map((item) =>
    item.isWorkdayFood
      ? { ...item, amount: workdayFoodAmount }
      : { ...item, amount: safeNonNegative(item.amount) },
  );
}

export interface MonthlyBudgetSummary {
  resolvedItems: BudgetItem[];
  workdayFoodMonthly: number;
  monthlyNetSalary: number;
  monthlySideIncome: number;
  annualSideIncome: number;
  regularMonthlyIncome: number;
  totalMonthlyAllocations: number;
  monthlySurplus: number;
  isOverAllocated: boolean;
  overAllocationAmount: number;
  regularSavingsRatePct: number;
  annualThr: number;
  thrToMarriageFund: number;
  thrToHoliday: number;
  annualTotalNetIncome: number;
  annualizedMonthlyIncome: number;
  annualMarriageSavings: number;
  netAnnualSavings: number;
  annualizedSavingsRatePct: number;
  categoryTotals: Record<BudgetCategory, number>;
  sinkingFundMonthly: number;
}

export function computeMonthlyBudgetSummary(state: NikahPlanState): MonthlyBudgetSummary {
  const resolvedItems = resolveBudgetItems(state);
  const workdayFoodMonthly = computeWorkdayFood(state.workdayFood);
  const monthlyNetSalary = safeNonNegative(state.income.monthlyNetSalary);

  let monthlySideIncome = 0;
  let annualSideIncome = 0;
  for (const s of state.income.sideIncomes) {
    const amt = safeNonNegative(s.amount);
    if (s.frequency === 'monthly') monthlySideIncome += amt;
    else annualSideIncome += amt;
  }

  const regularMonthlyIncome = monthlyNetSalary + monthlySideIncome;

  const categoryTotals: Record<BudgetCategory, number> = {
    bills: 0,
    living: 0,
    sinking: 0,
    flex: 0,
  };
  let totalMonthlyAllocations = 0;
  for (const item of resolvedItems) {
    const amt = safeNonNegative(item.amount);
    categoryTotals[item.category] += amt;
    totalMonthlyAllocations += amt;
  }

  const monthlySurplus = regularMonthlyIncome - totalMonthlyAllocations;
  const isOverAllocated = totalMonthlyAllocations > regularMonthlyIncome;
  const overAllocationAmount = Math.max(0, totalMonthlyAllocations - regularMonthlyIncome);
  const regularSavingsRatePct =
    regularMonthlyIncome > 0 ? (monthlySurplus / regularMonthlyIncome) * 100 : 0;

  const annualThr = safeNonNegative(state.income.annualThr);
  const splitPct = clampNumber(state.income.thrMarriageSplitPct, 0, 100);
  const thrToMarriageFund = Math.round(annualThr * (splitPct / 100));
  const thrToHoliday = Math.max(0, annualThr - thrToMarriageFund);

  const annualTotalNetIncome = regularMonthlyIncome * 12 + annualThr + annualSideIncome;
  const annualizedMonthlyIncome = Math.round(annualTotalNetIncome / 12);
  const annualMarriageSavings =
    Math.max(0, monthlySurplus) * 12 + thrToMarriageFund + annualSideIncome;
  const netAnnualSavings = monthlySurplus * 12 + thrToMarriageFund + annualSideIncome;
  const annualizedSavingsRatePct =
    annualTotalNetIncome > 0 ? (netAnnualSavings / annualTotalNetIncome) * 100 : 0;

  return {
    resolvedItems,
    workdayFoodMonthly,
    monthlyNetSalary,
    monthlySideIncome,
    annualSideIncome,
    regularMonthlyIncome,
    totalMonthlyAllocations,
    monthlySurplus,
    isOverAllocated,
    overAllocationAmount,
    regularSavingsRatePct,
    annualThr,
    thrToMarriageFund,
    thrToHoliday,
    annualTotalNetIncome,
    annualizedMonthlyIncome,
    annualMarriageSavings,
    netAnnualSavings,
    annualizedSavingsRatePct,
    categoryTotals,
    sinkingFundMonthly: categoryTotals.sinking,
  };
}

export interface EffectiveYield {
  grossRatePct: number;
  taxRatePct: number;
  netRatePct: number;
  monthlyRate: number;
  exceedsLpsRate: boolean;
}

export function computeEffectiveYield(cfg: YieldConfig): EffectiveYield {
  if (!cfg.enabled || cfg.instrument === 'none') {
    return {
      grossRatePct: 0,
      taxRatePct: 0,
      netRatePct: 0,
      monthlyRate: 0,
      exceedsLpsRate: false,
    };
  }
  const grossRatePct = clampNumber(cfg.grossAnnualRatePct, 0, 30);
  const taxRatePct = cfg.applyDepositTax ? 20 : 0;
  const netRatePct = grossRatePct * (1 - taxRatePct / 100);
  const monthlyRate = netRatePct / 100 / 12;
  const lpsCap = clampNumber(cfg.lpsRateCapPct, 0, 30);
  const isBankDeposit = cfg.instrument === 'digital_bank' || cfg.applyDepositTax;
  const exceedsLpsRate = isBankDeposit && grossRatePct > lpsCap;
  return {
    grossRatePct,
    taxRatePct,
    netRatePct,
    monthlyRate,
    exceedsLpsRate,
  };
}

export function buildMonthSequence(startMonth: string, targetMonth: string): string[] {
  const start = isValidYearMonth(startMonth) ? startMonth : '2026-11';
  const target = isValidYearMonth(targetMonth) ? targetMonth : addMonths(start, 14);
  const diff = monthsBetween(start, target);
  const steps = Math.max(1, Math.min(MAX_PROJECTION_MONTHS, diff));
  const out: string[] = [];
  for (let i = 0; i <= steps; i++) {
    out.push(addMonths(start, i));
  }
  return out;
}

export interface RunwayPoint {
  month: string;
  label: string;
  projectedBalance: number;
  actualBalance: number | null;
  forecastBalance: number | null;
  principalTotal: number;
  yieldTotal: number;
  isThrMonth: boolean;
  targetGoal: number;
}

export interface SinkingFundSummary {
  budgetedToDate: number;
  totalWithdrawn: number;
  netSinkingBalance: number;
}

export interface RunwayProjection {
  points: RunwayPoint[];
  effectiveYield: EffectiveYield;
  currentActualBalance: number;
  totalPrincipalLogged: number;
  estimatedYieldAtTarget: number;
  projectedBalanceAtTarget: number;
  progressPct: number;
  projectedCompletionMonth: string | null;
  status: 'ahead' | 'on_track' | 'behind';
  monthsDelta: number | null; // positive = ahead, negative = behind
  savingMonthsCount: number;
  lastLoggedMonth: string | null;
  ledgerRunningBalances: Record<string, number>;
  sinkingFundSummary: SinkingFundSummary;
}

export function computeRunwayProjection(state: NikahPlanState): RunwayProjection {
  const budget = computeMonthlyBudgetSummary(state);
  const effYield = computeEffectiveYield(state.savings.yieldConfig);
  const goal = safeNonNegative(state.savings.marriageFundGoal);
  const opening = safeNonNegative(state.savings.openingMarriageBalance);
  const thrMonth = Math.round(clampNumber(state.income.thrPayoutMonth, 1, 12));
  const monthlySaving = Math.max(0, budget.monthlySurplus);
  const annualSideMonthlySlice = Math.round(budget.annualSideIncome / 12);
  const sequence = buildMonthSequence(state.savings.startMonth, state.savings.targetDate);
  const startMonth = sequence[0];
  const targetDate = sequence[sequence.length - 1];

  // Aggregate check-ins by month
  const checkInsByMonth = new Map<string, { deposit: number; thr: number; sinking: number }>();
  const sortedCheckIns = [...state.savings.checkIns].sort((a, b) => a.month.localeCompare(b.month));
  let lastLoggedMonth: string | null = null;
  let totalWithdrawn = 0;

  for (const entry of sortedCheckIns) {
    if (!isValidYearMonth(entry.month)) continue;
    const prev = checkInsByMonth.get(entry.month) ?? { deposit: 0, thr: 0, sinking: 0 };
    const dep = safeNonNegative(entry.actualDeposit);
    const thr = safeNonNegative(entry.thrContribution);
    const sink = safeNonNegative(entry.sinkingWithdrawal);
    checkInsByMonth.set(entry.month, {
      deposit: prev.deposit + dep,
      thr: prev.thr + thr,
      sinking: prev.sinking + sink,
    });
    totalWithdrawn += sink;
    if (!lastLoggedMonth || entry.month > lastLoggedMonth) {
      lastLoggedMonth = entry.month;
    }
  }

  // Compute running balances for ledger rows independently so out-of-window entries also show values
  const ledgerRunningBalances: Record<string, number> = {};
  let runningLedger = opening;
  for (const entry of sortedCheckIns) {
    const interest = runningLedger * effYield.monthlyRate;
    runningLedger = runningLedger + interest + safeNonNegative(entry.actualDeposit) + safeNonNegative(entry.thrContribution);
    ledgerRunningBalances[entry.id] = Math.round(runningLedger);
  }

  // Track baseline plan trajectory (no check-in overrides)
  let plannedBal = opening;
  // Track actual/forecast trajectory
  let actualOrForecastBal = opening;
  let principalSoFar = opening;
  let totalPrincipalLogged = opening;
  let yieldAccumulated = 0;
  let currentActualBalance = opening;

  const hasCheckIns = lastLoggedMonth !== null;
  const points: RunwayPoint[] = [];

  for (let i = 0; i < sequence.length; i++) {
    const month = sequence[i];
    const monthNum = Number(month.split('-')[1]);
    const isThrMonth = monthNum === thrMonth;
    const isSavingMonth = i < sequence.length - 1; // wedding month itself is milestone, no payday added

    if (isSavingMonth) {
      const planInterest = plannedBal * effYield.monthlyRate;
      const planThr = isThrMonth ? budget.thrToMarriageFund : 0;
      plannedBal += planInterest + monthlySaving + planThr + (isThrMonth ? annualSideMonthlySlice : 0);
    }

    const isActualPhase = hasCheckIns && month <= (lastLoggedMonth as string);
    let actualVal: number | null = null;
    let forecastVal: number | null = null;

    if (isActualPhase) {
      const logged = checkInsByMonth.get(month);
      const interest = actualOrForecastBal * effYield.monthlyRate;
      const dep = logged ? logged.deposit : 0;
      const thr = logged ? logged.thr : 0;
      yieldAccumulated += interest;
      actualOrForecastBal += interest + dep + thr;
      principalSoFar += dep + thr;
      totalPrincipalLogged = principalSoFar;
      actualVal = Math.round(actualOrForecastBal);
      currentActualBalance = actualVal;
      if (month === lastLoggedMonth) {
        // Bridge point so forecast dashed line connects smoothly to last actual point
        forecastVal = actualVal;
      }
    } else if (!hasCheckIns) {
      if (i > 0) {
        const prevMonthNum = Number(sequence[i - 1].split('-')[1]);
        const interest = actualOrForecastBal * effYield.monthlyRate;
        const thr = prevMonthNum === thrMonth ? budget.thrToMarriageFund : 0;
        yieldAccumulated += interest;
        actualOrForecastBal += interest + monthlySaving + thr;
        principalSoFar += monthlySaving + thr;
      }
      forecastVal = Math.round(actualOrForecastBal);
    } else {
      // After lastLoggedMonth: forecast forward using monthlySaving + upcoming THR
      if (isSavingMonth) {
        const interest = actualOrForecastBal * effYield.monthlyRate;
        const thr = isThrMonth ? budget.thrToMarriageFund : 0;
        yieldAccumulated += interest;
        actualOrForecastBal += interest + monthlySaving + thr;
        principalSoFar += monthlySaving + thr;
      } else {
        // At wedding day milestone, add final month interest on balance carried into wedding month
        const interest = actualOrForecastBal * effYield.monthlyRate;
        yieldAccumulated += interest;
        actualOrForecastBal += interest;
      }
      forecastVal = Math.round(actualOrForecastBal);
    }

    points.push({
      month,
      label: formatMonthLabel(month, 'short'),
      projectedBalance: Math.round(plannedBal),
      actualBalance: actualVal,
      forecastBalance: forecastVal,
      principalTotal: Math.round(principalSoFar),
      yieldTotal: Math.round(yieldAccumulated),
      isThrMonth,
      targetGoal: goal,
    });
  }

  // If check-ins exist strictly after targetDate, keep currentActualBalance accurate
  if (hasCheckIns && (lastLoggedMonth as string) > targetDate) {
    currentActualBalance = Math.round(runningLedger);
    totalPrincipalLogged =
      opening +
      sortedCheckIns.reduce(
        (acc, e) => acc + safeNonNegative(e.actualDeposit) + safeNonNegative(e.thrContribution),
        0,
      );
  }

  const lastPoint = points[points.length - 1];
  const projectedBalanceAtTarget =
    lastPoint?.forecastBalance ?? lastPoint?.actualBalance ?? currentActualBalance;
  const estimatedYieldAtTarget = Math.max(0, lastPoint?.yieldTotal ?? 0);
  const progressPct = goal > 0 ? clampNumber((currentActualBalance / goal) * 100, 0, 999) : 100;

  // Determine completion month (check in-window first, then extend up to 120 months)
  let projectedCompletionMonth: string | null = null;
  if (goal === 0) {
    projectedCompletionMonth = startMonth;
  } else {
    for (const p of points) {
      const bal = p.actualBalance ?? p.forecastBalance ?? 0;
      if (bal >= goal) {
        projectedCompletionMonth = p.month;
        break;
      }
    }

    if (!projectedCompletionMonth && (monthlySaving > 0 || budget.thrToMarriageFund > 0 || effYield.monthlyRate > 0)) {
      let simBal = projectedBalanceAtTarget;
      for (let extra = 1; extra <= MAX_PROJECTION_MONTHS; extra++) {
        const m = addMonths(targetDate, extra);
        const mNum = Number(m.split('-')[1]);
        const thr = mNum === thrMonth ? budget.thrToMarriageFund : 0;
        simBal = simBal + simBal * effYield.monthlyRate + monthlySaving + thr;
        if (simBal >= goal) {
          projectedCompletionMonth = m;
          break;
        }
      }
    }
  }

  let status: 'ahead' | 'on_track' | 'behind';
  if (projectedBalanceAtTarget < goal) {
    status = 'behind';
  } else if (projectedCompletionMonth && projectedCompletionMonth < targetDate) {
    status = 'ahead';
  } else {
    status = 'on_track';
  }

  const monthsDelta =
    projectedCompletionMonth !== null ? monthsBetween(projectedCompletionMonth, targetDate) : null;

  // Sinking fund reconciliation across months logged (or elapsed count of distinct months)
  const distinctMonthsLogged = checkInsByMonth.size;
  const budgetedToDate = distinctMonthsLogged * budget.sinkingFundMonthly;

  return {
    points,
    effectiveYield: effYield,
    currentActualBalance,
    totalPrincipalLogged,
    estimatedYieldAtTarget,
    projectedBalanceAtTarget,
    progressPct,
    projectedCompletionMonth,
    status,
    monthsDelta,
    savingMonthsCount: Math.max(0, sequence.length - 1),
    lastLoggedMonth,
    ledgerRunningBalances,
    sinkingFundSummary: {
      budgetedToDate,
      totalWithdrawn,
      netSinkingBalance: budgetedToDate - totalWithdrawn,
    },
  };
}

export function getEffectiveCost(item: WeddingExpenseItem): number {
  const quote = safeNonNegative(item.actualQuote);
  return quote > 0 ? quote : safeNonNegative(item.estimatedCost);
}

export function getRemainingCost(item: WeddingExpenseItem): number {
  return Math.max(0, getEffectiveCost(item) - safeNonNegative(item.amountPaid));
}

export function computeContingency10Pct(expenses: WeddingExpenseItem[]): number {
  const base = expenses
    .filter((e) => e.category !== 'contingency')
    .reduce((sum, e) => sum + getEffectiveCost(e), 0);
  return Math.round(base * 0.1);
}

export interface CategoryBreakdownItem {
  category: WeddingCategory;
  effectiveTotal: number;
  paidTotal: number;
  remainingTotal: number;
  count: number;
}

export interface WeddingSummary {
  totalEstimated: number;
  totalActualQuoted: number;
  totalEffective: number;
  totalPaid: number;
  totalRemaining: number;
  goalVariance: number; // positive = over target
  cashStillNeededNow: number;
  projectedGapAtWedding: number;
  projectedSurplusAtWedding: number;
  paidPct: number;
  byCategory: CategoryBreakdownItem[];
}

export function computeWeddingSummary(
  expenses: WeddingExpenseItem[],
  marriageFundGoal: number,
  currentMarriageFund: number,
  projectedMarriageFundAtTarget: number,
): WeddingSummary {
  let totalEstimated = 0;
  let totalActualQuoted = 0;
  let totalEffective = 0;
  let totalPaid = 0;
  let totalRemaining = 0;

  const map = new Map<WeddingCategory, CategoryBreakdownItem>();

  for (const item of expenses) {
    const est = safeNonNegative(item.estimatedCost);
    const quote = safeNonNegative(item.actualQuote);
    const eff = getEffectiveCost(item);
    const paid = safeNonNegative(item.amountPaid);
    const rem = getRemainingCost(item);

    totalEstimated += est;
    totalActualQuoted += quote;
    totalEffective += eff;
    totalPaid += paid;
    totalRemaining += rem;

    const existing = map.get(item.category) ?? {
      category: item.category,
      effectiveTotal: 0,
      paidTotal: 0,
      remainingTotal: 0,
      count: 0,
    };
    existing.effectiveTotal += eff;
    existing.paidTotal += paid;
    existing.remainingTotal += rem;
    existing.count += 1;
    map.set(item.category, existing);
  }

  const goal = safeNonNegative(marriageFundGoal);
  const current = safeNonNegative(currentMarriageFund);
  const projected = safeNonNegative(projectedMarriageFundAtTarget);

  const byCategory = [...map.values()].sort((a, b) => b.effectiveTotal - a.effectiveTotal);

  return {
    totalEstimated,
    totalActualQuoted,
    totalEffective,
    totalPaid,
    totalRemaining,
    goalVariance: totalEffective - goal,
    cashStillNeededNow: Math.max(0, totalRemaining - current),
    projectedGapAtWedding: Math.max(0, totalRemaining - projected),
    projectedSurplusAtWedding: Math.max(0, projected - totalRemaining),
    paidPct: totalEffective > 0 ? clampNumber((totalPaid / totalEffective) * 100, 0, 100) : 0,
    byCategory,
  };
}

export interface StressTestSummary {
  weddingSpilloverToEmergency: number;
  emergencyRemainingAfterWedding: number;
  weddingLeftoverToEmergency: number;
  monthlyHouseholdExpense: number;
  emergencyRunwayMonths: number | null;
  emergencyRunwayWithLeftoverMonths: number | null;
  baselineEmergencyRunwayMonths: number | null;
  postMarriageMonthlyIncome: number;
  postMarriageMonthlyNet: number;
  healthLevel: 'healthy' | 'tight' | 'critical' | 'unset';
}

export function computeStressTest(
  state: NikahPlanState,
  projectedMarriageFundAtTarget: number,
  totalWeddingRemaining: number,
): StressTestSummary {
  const budget = computeMonthlyBudgetSummary(state);
  const emergencyFund = safeNonNegative(state.savings.emergencyFund);
  const monthlyHouseholdExpense = safeNonNegative(state.stressTest.postMarriageMonthlyExpense);
  const partnerIncome = safeNonNegative(state.stressTest.partnerMonthlyIncome);

  const weddingSpilloverToEmergency = Math.max(0, totalWeddingRemaining - projectedMarriageFundAtTarget);
  const emergencyRemainingAfterWedding = Math.max(0, emergencyFund - weddingSpilloverToEmergency);
  const weddingLeftoverToEmergency = Math.max(0, projectedMarriageFundAtTarget - totalWeddingRemaining);

  const emergencyRunwayMonths =
    monthlyHouseholdExpense > 0
      ? emergencyRemainingAfterWedding / monthlyHouseholdExpense
      : null;
  const emergencyRunwayWithLeftoverMonths =
    monthlyHouseholdExpense > 0
      ? (emergencyRemainingAfterWedding + weddingLeftoverToEmergency) / monthlyHouseholdExpense
      : null;
  const baselineEmergencyRunwayMonths =
    monthlyHouseholdExpense > 0 ? emergencyFund / monthlyHouseholdExpense : null;

  let healthLevel: StressTestSummary['healthLevel'] = 'unset';
  if (emergencyRunwayMonths !== null) {
    if (emergencyRunwayMonths >= 6) healthLevel = 'healthy';
    else if (emergencyRunwayMonths >= 3) healthLevel = 'tight';
    else healthLevel = 'critical';
  }

  const postMarriageMonthlyIncome = budget.regularMonthlyIncome + partnerIncome;
  const postMarriageMonthlyNet = postMarriageMonthlyIncome - monthlyHouseholdExpense;

  return {
    weddingSpilloverToEmergency,
    emergencyRemainingAfterWedding,
    weddingLeftoverToEmergency,
    monthlyHouseholdExpense,
    emergencyRunwayMonths,
    emergencyRunwayWithLeftoverMonths,
    baselineEmergencyRunwayMonths,
    postMarriageMonthlyIncome,
    postMarriageMonthlyNet,
    healthLevel,
  };
}
