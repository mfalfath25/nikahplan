import type {
  BudgetCategory,
  BudgetItem,
  CheckInEntry,
  NikahPlanState,
  PaymentStatus,
  SideIncomeItem,
  WeddingCategory,
  WeddingExpenseItem,
  YieldInstrument,
} from '../types';
import { clampNumber, isValidYearMonth, safeNonNegative } from '../utils/currency';
import { createDemoState } from './demoData';

export const STORAGE_KEY = 'nikahplan:v1:state';
export const THEME_STORAGE_KEY = 'nikahplan:theme';

const BUDGET_CATEGORIES = new Set<BudgetCategory>(['bills', 'living', 'sinking', 'flex']);
const WEDDING_CATEGORIES = new Set<WeddingCategory>([
  'mahar',
  'kua',
  'venue',
  'attire',
  'documentation',
  'invitations',
  'contingency',
  'post_marriage',
]);
const PAYMENT_STATUSES = new Set<PaymentStatus>(['planned', 'dp_paid', 'fully_paid']);
const YIELD_INSTRUMENTS = new Set<YieldInstrument>(['none', 'rdpu', 'digital_bank', 'custom']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function safeString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function makeFallbackId(prefix: string, idx: number): string {
  return `${prefix}-${idx}-${Date.now().toString(36)}`;
}

export function sanitizeState(raw: unknown): NikahPlanState {
  const demo = createDemoState();
  if (!isRecord(raw)) return demo;

  const incRaw = isRecord(raw.income) ? raw.income : {};
  const sideRaw = Array.isArray(incRaw.sideIncomes) ? incRaw.sideIncomes : [];
  const sideIncomes: SideIncomeItem[] = sideRaw
    .filter(isRecord)
    .map((s, idx) => ({
      id: safeString(s.id, makeFallbackId('si', idx)),
      name: safeString(s.name, 'Side income').slice(0, 100),
      amount: safeNonNegative(s.amount),
      frequency: s.frequency === 'annual' ? 'annual' : 'monthly',
    }));

  const wfRaw = isRecord(raw.workdayFood) ? raw.workdayFood : {};
  const workdayFood = {
    pricePerMeal: safeNonNegative(wfRaw.pricePerMeal ?? demo.workdayFood.pricePerMeal, 10_000_000),
    mealsPerDay: clampNumber(wfRaw.mealsPerDay ?? demo.workdayFood.mealsPerDay, 0, 10),
    daysPerWeek: clampNumber(wfRaw.daysPerWeek ?? demo.workdayFood.daysPerWeek, 0, 7),
    weeksPerMonth: clampNumber(wfRaw.weeksPerMonth ?? demo.workdayFood.weeksPerMonth, 0, 6),
  };

  const budgetRaw = Array.isArray(raw.budgetItems) ? raw.budgetItems : demo.budgetItems;
  const budgetItems: BudgetItem[] = budgetRaw.filter(isRecord).map((b, idx) => {
    const cat = BUDGET_CATEGORIES.has(b.category as BudgetCategory)
      ? (b.category as BudgetCategory)
      : 'flex';
    const amount = safeNonNegative(b.amount);
    const maxDefault = Math.max(2_000_000, amount * 2);
    return {
      id: safeString(b.id, makeFallbackId('b', idx)),
      name: safeString(b.name, 'Budget item').slice(0, 120),
      category: cat,
      amount,
      sliderMax: Math.max(100_000, safeNonNegative(b.sliderMax ?? maxDefault, 1e11)),
      ...(b.isWorkdayFood === true ? { isWorkdayFood: true } : {}),
    };
  });

  const savRaw = isRecord(raw.savings) ? raw.savings : {};
  const yRaw = isRecord(savRaw.yieldConfig) ? savRaw.yieldConfig : {};
  const instrument = YIELD_INSTRUMENTS.has(yRaw.instrument as YieldInstrument)
    ? (yRaw.instrument as YieldInstrument)
    : demo.savings.yieldConfig.instrument;

  const ciRaw = Array.isArray(savRaw.checkIns) ? savRaw.checkIns : demo.savings.checkIns;
  const checkIns: CheckInEntry[] = ciRaw
    .filter(isRecord)
    .filter((c) => isValidYearMonth(safeString(c.month)))
    .map((c, idx) => ({
      id: safeString(c.id, makeFallbackId('ci', idx)),
      month: safeString(c.month),
      actualDeposit: safeNonNegative(c.actualDeposit),
      thrContribution: safeNonNegative(c.thrContribution),
      sinkingWithdrawal: safeNonNegative(c.sinkingWithdrawal),
      note: safeString(c.note).slice(0, 240),
    }));

  const expRaw = Array.isArray(raw.expenses) ? raw.expenses : demo.expenses;
  const expenses: WeddingExpenseItem[] = expRaw.filter(isRecord).map((e, idx) => {
    const cat = WEDDING_CATEGORIES.has(e.category as WeddingCategory)
      ? (e.category as WeddingCategory)
      : 'venue';
    const status = PAYMENT_STATUSES.has(e.status as PaymentStatus)
      ? (e.status as PaymentStatus)
      : 'planned';
    return {
      id: safeString(e.id, makeFallbackId('ex', idx)),
      category: cat,
      name: safeString(e.name, 'Wedding item').slice(0, 140),
      estimatedCost: safeNonNegative(e.estimatedCost),
      actualQuote: safeNonNegative(e.actualQuote),
      amountPaid: safeNonNegative(e.amountPaid),
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(safeString(e.dueDate))
        ? safeString(e.dueDate)
        : '2027-12-01',
      vendorName: safeString(e.vendorName, '—').slice(0, 120),
      vendorContact: safeString(e.vendorContact, '—').slice(0, 120),
      status,
    };
  });

  const stRaw = isRecord(raw.stressTest) ? raw.stressTest : {};

  return {
    schemaVersion: 1,
    income: {
      monthlyNetSalary: safeNonNegative(
        incRaw.monthlyNetSalary ?? demo.income.monthlyNetSalary,
      ),
      annualThr: safeNonNegative(incRaw.annualThr ?? demo.income.annualThr),
      thrPayoutMonth: Math.round(
        clampNumber(incRaw.thrPayoutMonth ?? demo.income.thrPayoutMonth, 1, 12),
      ),
      thrMarriageSplitPct: clampNumber(
        incRaw.thrMarriageSplitPct ?? demo.income.thrMarriageSplitPct,
        0,
        100,
      ),
      sideIncomes,
    },
    workdayFood,
    budgetItems,
    savings: {
      emergencyFund: safeNonNegative(savRaw.emergencyFund ?? demo.savings.emergencyFund),
      marriageFundGoal: safeNonNegative(
        savRaw.marriageFundGoal ?? demo.savings.marriageFundGoal,
      ),
      openingMarriageBalance: safeNonNegative(savRaw.openingMarriageBalance ?? 0),
      startMonth: isValidYearMonth(safeString(savRaw.startMonth))
        ? safeString(savRaw.startMonth)
        : demo.savings.startMonth,
      targetDate: isValidYearMonth(safeString(savRaw.targetDate))
        ? safeString(savRaw.targetDate)
        : demo.savings.targetDate,
      yieldConfig: {
        enabled: typeof yRaw.enabled === 'boolean' ? yRaw.enabled : demo.savings.yieldConfig.enabled,
        instrument,
        grossAnnualRatePct: clampNumber(
          yRaw.grossAnnualRatePct ?? demo.savings.yieldConfig.grossAnnualRatePct,
          0,
          30,
        ),
        applyDepositTax:
          typeof yRaw.applyDepositTax === 'boolean'
            ? yRaw.applyDepositTax
            : demo.savings.yieldConfig.applyDepositTax,
        lpsRateCapPct: clampNumber(
          yRaw.lpsRateCapPct ?? demo.savings.yieldConfig.lpsRateCapPct,
          0,
          30,
        ),
      },
      checkIns,
    },
    expenses,
    stressTest: {
      enabled: typeof stRaw.enabled === 'boolean' ? stRaw.enabled : false,
      postMarriageMonthlyExpense: safeNonNegative(
        stRaw.postMarriageMonthlyExpense ?? demo.stressTest.postMarriageMonthlyExpense,
      ),
      partnerMonthlyIncome: safeNonNegative(stRaw.partnerMonthlyIncome ?? 0),
    },
  };
}

export function loadState(): NikahPlanState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDemoState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createDemoState();
  }
}

export function saveState(state: NikahPlanState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or storage-blocked errors; in-memory state keeps working.
  }
}

export function getStorageByteSize(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Blob([raw]).size : 0;
  } catch {
    return 0;
  }
}

export function parseImportedBackup(
  jsonText: string,
): { ok: true; state: NikahPlanState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'File is not valid JSON. Choose a NikahPlan backup file.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Backup JSON must be an object with NikahPlan fields.' };
  }

  const requiredKeys = ['income', 'budgetItems', 'savings', 'expenses'] as const;
  const missing = requiredKeys.filter((k) => !(k in parsed));
  if (missing.length > 0) {
    return {
      ok: false,
      error: `Missing required sections: ${missing.join(', ')}.`,
    };
  }

  if (!Array.isArray(parsed.budgetItems) || !Array.isArray(parsed.expenses)) {
    return { ok: false, error: 'budgetItems and expenses must be arrays.' };
  }

  return { ok: true, state: sanitizeState(parsed) };
}
