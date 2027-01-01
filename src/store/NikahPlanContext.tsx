import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import type {
  BudgetItem,
  CheckInEntry,
  IncomeConfig,
  NikahPlanState,
  SavingsConfig,
  SideIncomeItem,
  StressTestConfig,
  WeddingExpenseItem,
  WorkdayFoodConfig,
  YieldConfig,
} from '../types';
import {
  computeContingency10Pct,
  computeMonthlyBudgetSummary,
  computeRunwayProjection,
  computeStressTest,
  computeWeddingSummary,
  type MonthlyBudgetSummary,
  type RunwayProjection,
  type StressTestSummary,
  type WeddingSummary,
} from '../utils/projections';
import { createDemoState } from './demoData';
import { STORAGE_KEY, loadState, sanitizeState, saveState } from './persistence';

export type Action =
  | { type: 'UPDATE_INCOME'; patch: Partial<IncomeConfig> }
  | { type: 'ADD_SIDE_INCOME'; item: SideIncomeItem }
  | { type: 'DELETE_SIDE_INCOME'; id: string }
  | { type: 'UPDATE_WORKDAY_FOOD'; patch: Partial<WorkdayFoodConfig> }
  | { type: 'ADD_BUDGET_ITEM'; item: BudgetItem }
  | { type: 'UPDATE_BUDGET_ITEM'; id: string; patch: Partial<BudgetItem> }
  | { type: 'DELETE_BUDGET_ITEM'; id: string }
  | { type: 'UPDATE_SAVINGS'; patch: Partial<SavingsConfig> }
  | { type: 'UPDATE_YIELD'; patch: Partial<YieldConfig> }
  | { type: 'UPSERT_CHECK_IN'; entry: CheckInEntry }
  | { type: 'DELETE_CHECK_IN'; id: string }
  | { type: 'UPSERT_EXPENSE'; item: WeddingExpenseItem }
  | { type: 'DELETE_EXPENSE'; id: string }
  | { type: 'RECALC_CONTINGENCY' }
  | { type: 'UPDATE_STRESS_TEST'; patch: Partial<StressTestConfig> }
  | { type: 'IMPORT_STATE'; state: NikahPlanState }
  | { type: 'RESET_DEMO' };

function reducer(state: NikahPlanState, action: Action): NikahPlanState {
  switch (action.type) {
    case 'UPDATE_INCOME':
      return { ...state, income: { ...state.income, ...action.patch } };
    case 'ADD_SIDE_INCOME':
      return {
        ...state,
        income: {
          ...state.income,
          sideIncomes: [...state.income.sideIncomes, action.item],
        },
      };
    case 'DELETE_SIDE_INCOME':
      return {
        ...state,
        income: {
          ...state.income,
          sideIncomes: state.income.sideIncomes.filter((s) => s.id !== action.id),
        },
      };
    case 'UPDATE_WORKDAY_FOOD':
      return { ...state, workdayFood: { ...state.workdayFood, ...action.patch } };
    case 'ADD_BUDGET_ITEM':
      return { ...state, budgetItems: [...state.budgetItems, action.item] };
    case 'UPDATE_BUDGET_ITEM':
      return {
        ...state,
        budgetItems: state.budgetItems.map((b) =>
          b.id === action.id ? { ...b, ...action.patch } : b,
        ),
      };
    case 'DELETE_BUDGET_ITEM':
      return {
        ...state,
        budgetItems: state.budgetItems.filter((b) => b.id !== action.id),
      };
    case 'UPDATE_SAVINGS':
      return { ...state, savings: { ...state.savings, ...action.patch } };
    case 'UPDATE_YIELD':
      return {
        ...state,
        savings: {
          ...state.savings,
          yieldConfig: { ...state.savings.yieldConfig, ...action.patch },
        },
      };
    case 'UPSERT_CHECK_IN': {
      const exists = state.savings.checkIns.some((c) => c.id === action.entry.id);
      const next = exists
        ? state.savings.checkIns.map((c) => (c.id === action.entry.id ? action.entry : c))
        : [...state.savings.checkIns, action.entry];
      next.sort((a, b) => a.month.localeCompare(b.month));
      return { ...state, savings: { ...state.savings, checkIns: next } };
    }
    case 'DELETE_CHECK_IN':
      return {
        ...state,
        savings: {
          ...state.savings,
          checkIns: state.savings.checkIns.filter((c) => c.id !== action.id),
        },
      };
    case 'UPSERT_EXPENSE': {
      const exists = state.expenses.some((e) => e.id === action.item.id);
      const next = exists
        ? state.expenses.map((e) => (e.id === action.item.id ? action.item : e))
        : [...state.expenses, action.item];
      return { ...state, expenses: next };
    }
    case 'DELETE_EXPENSE':
      return {
        ...state,
        expenses: state.expenses.filter((e) => e.id !== action.id),
      };
    case 'RECALC_CONTINGENCY': {
      const target = computeContingency10Pct(state.expenses);
      const existing = state.expenses.find((e) => e.category === 'contingency');
      if (existing) {
        return {
          ...state,
          expenses: state.expenses.map((e) =>
            e.id === existing.id
              ? { ...e, estimatedCost: target, actualQuote: 0 }
              : e,
          ),
        };
      }
      return {
        ...state,
        expenses: [
          ...state.expenses,
          {
            id: `ex-contingency-${Date.now().toString(36)}`,
            category: 'contingency',
            name: 'Contingency Buffer (10%)',
            estimatedCost: target,
            actualQuote: 0,
            amountPaid: 0,
            dueDate: `${state.savings.targetDate}-01`,
            vendorName: 'Internal Reserve',
            vendorContact: '—',
            status: 'planned',
          },
        ],
      };
    }
    case 'UPDATE_STRESS_TEST':
      return { ...state, stressTest: { ...state.stressTest, ...action.patch } };
    case 'IMPORT_STATE':
      return sanitizeState(action.state);
    case 'RESET_DEMO':
      return createDemoState();
    default:
      return state;
  }
}

interface DerivedMetrics {
  budget: MonthlyBudgetSummary;
  runway: RunwayProjection;
  wedding: WeddingSummary;
  stress: StressTestSummary;
}

interface NikahPlanContextValue {
  state: NikahPlanState;
  dispatch: Dispatch<Action>;
  derived: DerivedMetrics;
}

const NikahPlanContext = createContext<NikahPlanContextValue | null>(null);

export function NikahPlanProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          dispatch({ type: 'IMPORT_STATE', state: sanitizeState(JSON.parse(e.newValue)) });
        } catch {
          // Ignore malformed cross-tab payload.
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const derived = useMemo<DerivedMetrics>(() => {
    const budget = computeMonthlyBudgetSummary(state);
    const runway = computeRunwayProjection(state);
    const wedding = computeWeddingSummary(
      state.expenses,
      state.savings.marriageFundGoal,
      runway.currentActualBalance,
      runway.projectedBalanceAtTarget,
    );
    const stress = computeStressTest(
      state,
      runway.projectedBalanceAtTarget,
      wedding.totalRemaining,
    );
    return { budget, runway, wedding, stress };
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, derived }), [state, derived]);
  return <NikahPlanContext.Provider value={value}>{children}</NikahPlanContext.Provider>;
}

export function useNikahPlan(): NikahPlanContextValue {
  const ctx = useContext(NikahPlanContext);
  if (!ctx) throw new Error('useNikahPlan must be used inside NikahPlanProvider');
  return ctx;
}
