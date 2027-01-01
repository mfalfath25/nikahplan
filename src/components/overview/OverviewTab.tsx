import { ArrowRight } from 'lucide-react';
import {
  PAYMENT_STATUS_LABELS,
  WEDDING_CATEGORY_LABELS,
  type TabId,
} from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatDateShort, formatIDR, formatMonthLabel } from '../../utils/currency';
import { getEffectiveCost, getRemainingCost } from '../../utils/projections';
import { FormulaTooltip } from '../common/FormulaTooltip';
import { StatusBadge } from '../common/StatusBadge';
import { RunwayChart } from '../savings/RunwayChart';
import { StressTestCard } from '../savings/StressTestCard';
import { PaydayStrip } from './PaydayStrip';

interface OverviewTabProps {
  onNavigate: (tab: TabId) => void;
  onQuickLogCheckIn: () => void;
}

export function OverviewTab({ onNavigate, onQuickLogCheckIn }: OverviewTabProps) {
  const { state, derived } = useNikahPlan();
  const { budget, runway, wedding, stress } = derived;

  const targetLabel = formatMonthLabel(state.savings.targetDate, 'short');
  const diffGoal = runway.projectedBalanceAtTarget - state.savings.marriageFundGoal;

  const findingText = budget.isOverAllocated
    ? `Monthly budget exceeds regular income by ${formatIDR(budget.overAllocationAmount)} — rebalance before relying on THR.`
    : runway.status === 'behind'
      ? `Projected ${formatIDR(runway.projectedBalanceAtTarget)} by ${targetLabel} (${formatIDR(Math.abs(diffGoal))} short of goal).`
      : `On pace for ${formatIDR(runway.projectedBalanceAtTarget)} by ${targetLabel} — ${formatIDR(Math.max(0, diffGoal))} above goal, emergency fund intact.`;

  const statusBadge =
    runway.status === 'ahead'
      ? { tone: 'positive' as const, label: 'Ahead' }
      : runway.status === 'on_track'
        ? { tone: 'positive' as const, label: 'On track' }
        : { tone: 'negative' as const, label: 'Behind' };

  const activeRunway = state.stressTest.enabled
    ? stress.emergencyRunwayMonths
    : stress.baselineEmergencyRunwayMonths;

  const upcomingUnpaid = [...state.expenses]
    .filter((e) => getRemainingCost(e) > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const topCategories = wedding.byCategory.slice(0, 6);
  const maxCatTotal = Math.max(1, topCategories[0]?.effectiveTotal ?? 1);

  return (
    <div className="space-y-4">
      {/* Title Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-1">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)] m-0">
            Overview
          </h1>
          <p
            className={`mt-1 text-[14px] m-0 ${
              budget.isOverAllocated || runway.status === 'behind'
                ? 'text-[var(--negative)]'
                : 'text-[var(--muted)]'
            }`}
          >
            {findingText}
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickLogCheckIn}
          className="btn btn-primary"
        >
          Log monthly check-in
        </button>
      </div>

      {/* Divided 4-cell KPI strip */}
      <section className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2 border-b border-[var(--border)] sm:border-r lg:border-b-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--muted)]">
              Marriage Fund balance
            </span>
            <StatusBadge tone={statusBadge.tone}>{statusBadge.label}</StatusBadge>
          </div>
          <div>
            <div className="num whitespace-nowrap text-[26px] sm:text-[28px] font-bold tracking-tight text-[var(--text)] leading-tight">
              {formatIDR(runway.currentActualBalance)}
            </div>
            <div className="mt-1 num text-[13px] text-[var(--muted)]">
              {runway.progressPct.toFixed(1)}% of {formatIDR(state.savings.marriageFundGoal)} goal
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2 border-b border-[var(--border)] lg:border-r lg:border-b-0">
          <div className="flex items-center gap-1">
            <span className="text-[13px] font-medium text-[var(--muted)]">
              Monthly surplus
            </span>
            <FormulaTooltip
              label="Regular monthly surplus"
              formula="Regular Net Income − Monthly Allocations"
              description="Calculated excluding THR so regular months stay cashflow-positive. Savings rate is surplus divided by regular monthly net income."
            />
          </div>
          <div>
            <div
              className={`num whitespace-nowrap text-[22px] sm:text-[24px] font-bold leading-tight ${
                budget.monthlySurplus < 0 ? 'text-[var(--negative)]' : 'text-[var(--text)]'
              }`}
            >
              {formatIDR(budget.monthlySurplus)}
            </div>
            <div className="mt-1 num text-[13px] text-[var(--muted)]">
              {budget.regularSavingsRatePct.toFixed(1)}% savings rate (excl. THR)
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2 border-b border-[var(--border)] sm:border-b-0 sm:border-r">
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Emergency fund (separate)
          </span>
          <div>
            <div className="num whitespace-nowrap text-[22px] sm:text-[24px] font-bold text-[var(--text)] leading-tight">
              {formatIDR(
                state.stressTest.enabled
                  ? stress.emergencyRemainingAfterWedding
                  : state.savings.emergencyFund,
              )}
            </div>
            <div className="mt-1 num text-[13px] text-[var(--muted)]">
              {activeRunway === null ? 'Set post-wedding expense' : `${activeRunway.toFixed(1)} mo runway`}
              {state.stressTest.enabled ? ' (stress test)' : ''}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-2">
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Wedding bills remaining
          </span>
          <div>
            <div className="num whitespace-nowrap text-[22px] sm:text-[24px] font-bold text-[var(--text)] leading-tight">
              {formatIDR(wedding.totalRemaining)}
            </div>
            <div className="mt-1 num text-[13px] text-[var(--muted)]">
              {formatIDR(wedding.totalPaid)} paid of {formatIDR(wedding.totalEffective)}
            </div>
          </div>
        </div>
      </section>

      {/* Signature 13-month payday map */}
      <PaydayStrip />

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="card p-5 lg:col-span-7 flex flex-col gap-4 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
                Marriage Fund Trajectory
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
                Projected completion:{' '}
                <strong className="font-medium text-[var(--text)]">
                  {runway.projectedCompletionMonth
                    ? formatMonthLabel(runway.projectedCompletionMonth, 'short')
                    : 'Not reached at current surplus'}
                </strong>
                {runway.monthsDelta !== null && runway.monthsDelta !== 0 && (
                  <span className="ml-1.5 text-[var(--muted)]">
                    ({Math.abs(runway.monthsDelta)} mo {runway.monthsDelta > 0 ? 'ahead of' : 'past'} target)
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className="btn btn-ghost btn-sm text-[var(--text)]"
            >
              Open runway
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <RunwayChart
            points={runway.points}
            goal={state.savings.marriageFundGoal}
            height={268}
          />
          <dl className="m-0 mt-auto well p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
            <div>
              <dt className="text-[12px] text-[var(--muted)]">Principal logged</dt>
              <dd className="m-0 mt-0.5 num font-semibold text-[var(--text)]">
                {formatIDR(runway.totalPrincipalLogged)}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[var(--muted)]">Est. net yield</dt>
              <dd className="m-0 mt-0.5 num font-semibold text-[var(--positive)]">
                +{formatIDR(runway.estimatedYieldAtTarget)}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[var(--muted)]">Projected at {targetLabel}</dt>
              <dd className="m-0 mt-0.5 num font-semibold text-[var(--data-primary)]">
                {formatIDR(runway.projectedBalanceAtTarget)}
              </dd>
            </div>
          </dl>
        </section>

        <div className="lg:col-span-5 flex flex-col [&>section]:flex-1">
          <StressTestCard compact />
        </div>
      </div>

      {/* Secondary 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="card p-5 lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
                Wedding Budget by Category
              </h2>
              <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0 num">
                {formatIDR(wedding.totalEffective)} effective total vs {formatIDR(state.savings.marriageFundGoal)} goal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="btn btn-ghost btn-sm text-[var(--text)]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {topCategories.length === 0 ? (
            <p className="text-[13px] text-[var(--muted)] py-4 m-0">No wedding expenses yet.</p>
          ) : (
            <div className="space-y-3">
              {topCategories.map((cat, idx) => {
                const width = Math.max(2, (cat.effectiveTotal / maxCatTotal) * 100);
                return (
                  <div key={cat.category}>
                    <div className="flex items-baseline justify-between gap-2 text-[13px]">
                      <span className="text-[var(--text)]">
                        {WEDDING_CATEGORY_LABELS[cat.category]}
                      </span>
                      <span className="num font-medium text-[var(--text)]">
                        {formatIDR(cat.effectiveTotal)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full rounded-full bg-[var(--rule)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${width}%`,
                          background: idx === 0 ? 'var(--data-primary)' : 'var(--data-secondary)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card p-5 lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
                Upcoming Vendor Due Dates
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--muted)] m-0">
                Next unpaid installments sorted by due date
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="btn btn-ghost btn-sm text-[var(--text)]"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {upcomingUnpaid.length === 0 ? (
            <p className="text-[13px] text-[var(--muted)] py-4 m-0">
              All listed wedding items are fully paid.
            </p>
          ) : (
            <ul className="m-0 p-0 list-none divide-y divide-[var(--rule)]">
              {upcomingUnpaid.map((item) => {
                const rem = getRemainingCost(item);
                const eff = getEffectiveCost(item);
                const badgeTone =
                  item.status === 'dp_paid'
                    ? 'warning'
                    : item.status === 'fully_paid'
                      ? 'positive'
                      : 'neutral';
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[var(--text)]">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[var(--muted)] num">
                        Due {formatDateShort(item.dueDate)} · {item.vendorName}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="hidden sm:block">
                        <StatusBadge tone={badgeTone}>
                          {PAYMENT_STATUS_LABELS[item.status]}
                        </StatusBadge>
                      </div>
                      <div className="text-right">
                        <div className="num text-[13px] font-semibold text-[var(--text)]">
                          {formatIDR(rem)}
                        </div>
                        <div className="num text-[11px] text-[var(--faint)]">
                          of {formatIDR(eff)}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
