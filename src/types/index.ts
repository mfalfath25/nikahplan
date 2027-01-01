export type TabId = 'overview' | 'budget' | 'savings' | 'expenses' | 'settings';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface SideIncomeItem {
  id: string;
  name: string;
  amount: number;
  frequency: 'monthly' | 'annual';
}

export interface IncomeConfig {
  monthlyNetSalary: number;
  annualThr: number;
  thrPayoutMonth: number; // 1–12
  thrMarriageSplitPct: number; // 0–100
  sideIncomes: SideIncomeItem[];
}

export type BudgetCategory = 'bills' | 'living' | 'sinking' | 'flex';

export interface WorkdayFoodConfig {
  pricePerMeal: number;
  mealsPerDay: number;
  daysPerWeek: number;
  weeksPerMonth: number;
}

export interface BudgetItem {
  id: string;
  name: string;
  category: BudgetCategory;
  amount: number;
  sliderMax: number;
  isWorkdayFood?: boolean;
}

export type YieldInstrument = 'none' | 'rdpu' | 'digital_bank' | 'custom';

export interface YieldConfig {
  enabled: boolean;
  instrument: YieldInstrument;
  grossAnnualRatePct: number;
  applyDepositTax: boolean;
  lpsRateCapPct: number;
}

export interface CheckInEntry {
  id: string;
  month: string; // YYYY-MM
  actualDeposit: number;
  thrContribution: number;
  sinkingWithdrawal: number;
  note: string;
}

export interface SavingsConfig {
  emergencyFund: number;
  marriageFundGoal: number;
  openingMarriageBalance: number;
  startMonth: string; // YYYY-MM
  targetDate: string; // YYYY-MM
  yieldConfig: YieldConfig;
  checkIns: CheckInEntry[];
}

export type WeddingCategory =
  | 'mahar'
  | 'kua'
  | 'venue'
  | 'attire'
  | 'documentation'
  | 'invitations'
  | 'contingency'
  | 'post_marriage';

export type PaymentStatus = 'planned' | 'dp_paid' | 'fully_paid';

export interface WeddingExpenseItem {
  id: string;
  category: WeddingCategory;
  name: string;
  estimatedCost: number;
  actualQuote: number; // 0 means not yet quoted; effective cost falls back to estimatedCost
  amountPaid: number;
  dueDate: string; // YYYY-MM-DD
  vendorName: string;
  vendorContact: string;
  status: PaymentStatus;
}

export interface StressTestConfig {
  enabled: boolean;
  postMarriageMonthlyExpense: number;
  partnerMonthlyIncome: number;
}

export interface NikahPlanState {
  schemaVersion: 1;
  income: IncomeConfig;
  workdayFood: WorkdayFoodConfig;
  budgetItems: BudgetItem[];
  savings: SavingsConfig;
  expenses: WeddingExpenseItem[];
  stressTest: StressTestConfig;
}

export const BUDGET_CATEGORY_LABELS: Record<BudgetCategory, string> = {
  bills: 'Bills & Subscriptions',
  living: 'Personal Living',
  sinking: 'Irregular / Sinking Fund',
  flex: 'Flex & Lifestyle',
};

export const WEDDING_CATEGORY_LABELS: Record<WeddingCategory, string> = {
  mahar: 'Mahar / Seserahan',
  kua: 'KUA / Administration',
  venue: 'Venue & Catering',
  attire: 'Attire & MUA',
  documentation: 'Documentation',
  invitations: 'Invitations / Souvenirs',
  contingency: 'Contingency (10%)',
  post_marriage: 'Post-Marriage Setup',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  planned: 'Planned',
  dp_paid: 'DP Paid',
  fully_paid: 'Fully Paid',
};

export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const MONTH_NAMES_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
