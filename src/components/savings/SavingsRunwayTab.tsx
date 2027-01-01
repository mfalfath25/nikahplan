import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import type { CheckInEntry } from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR, formatMonthLabel } from '../../utils/currency';
import { CurrencyInput } from '../common/CurrencyInput';
import { StatusBadge } from '../common/StatusBadge';
import { CheckInLedger } from './CheckInLedger';
import { CheckInModal } from './CheckInModal';
import { RunwayChart } from './RunwayChart';
import { StressTestCard } from './StressTestCard';
import { YieldSimulatorCard } from './YieldSimulatorCard';

interface SavingsRunwayTabProps {
  openCheckInSignal: number;
}

export function SavingsRunwayTab({ openCheckInSignal }: SavingsRunwayTabProps) {
  const { state, dispatch, derived } = useNikahPlan();
  const { savings } = state;
  const { runway, budget, stress } = derived;

  const [modalOpen, setModalOpen] = useState(openCheckInSignal > 0);
  const [editingEntry, setEditingEntry] = useState<CheckInEntry | null>(null);
  const [seenSignal, setSeenSignal] = useState(openCheckInSignal);

  if (openCheckInSignal !== seenSignal) {
    setSeenSignal(openCheckInSignal);
    if (openCheckInSignal > 0) {
      setEditingEntry(null);
      setModalOpen(true);
    }
  }

  const emergencyId = useId();
  const goalId = useId();
  const targetId = useId();
  const startId = useId();

  const statusMeta =
    runway.status === 'ahead'
      ? { tone: 'positive' as const, label: 'Ahead of schedule' }
      : runway.status === 'on_track'
        ? { tone: 'positive' as const, label: 'On track' }
        : { tone: 'negative' as const, label: 'Behind schedule' };

  const progressVisual = Math.min(100, Math.max(0, runway.progressPct));
  const lastMonth = runway.lastLoggedMonth ?? savings.startMonth;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-1">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)] m-0">
              Savings &amp; Runway
            </h1>
            <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
          </div>
          <p className="mt-1 text-[14px] text-[var(--muted)] m-0">
            Projected goal completion:{' '}
            <strong className="font-medium text-[var(--text)]">
              {runway.projectedCompletionMonth
                ? formatMonthLabel(runway.projectedCompletionMonth, 'long')
                : 'Not reached at current monthly surplus'}
            </strong>
            {runway.monthsDelta !== null && runway.monthsDelta !== 0 && (
              <span className="ml-1">
                ({Math.abs(runway.monthsDelta)} month{Math.abs(runway.monthsDelta) === 1 ? '' : 's'}{' '}
                {runway.monthsDelta > 0 ? 'early' : 'late'})
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEntry(null);
            setModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Log monthly check-in
        </button>
      </div>

      {/* Separate Pools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="card p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
                Existing Liquid Savings / Emergency Fund
              </h2>
              <StatusBadge tone="neutral">Separate pool</StatusBadge>
            </div>
            <p className="mt-1 text-[13px] text-[var(--muted)] m-0">
              Untouchable safety reserve kept separate from wedding vendor spending.
            </p>
          </div>

          <div>
            <label htmlFor={emergencyId} className="block text-[12px] font-medium text-[var(--muted)] mb-1">
              Current balance
            </label>
            <CurrencyInput
              id={emergencyId}
              value={savings.emergencyFund}
              onChange={(val) =>
                dispatch({ type: 'UPDATE_SAVINGS', patch: { emergencyFund: val } })
              }
            />
            <div className="mt-2.5 flex items-center justify-between text-[12px] text-[var(--muted)] num">
              <span>Baseline runway (at {formatIDR(state.stressTest.postMarriageMonthlyExpense)}/mo)</span>
              <span className="font-semibold text-[var(--text)]">
                {stress.baselineEmergencyRunwayMonths === null
                  ? '—'
                  : `${stress.baselineEmergencyRunwayMonths.toFixed(1)} mo`}
              </span>
            </div>
          </div>
        </section>

        <section className="card p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
                Marriage Fund Goal
              </h2>
              <span className="num text-[12px] font-semibold text-[var(--data-primary)]">
                {runway.progressPct.toFixed(1)}%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full rounded-full bg-[var(--rule)] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${progressVisual}%`,
                  background: 'var(--data-primary)',
                }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[12px] text-[var(--muted)] num">
              <span>{formatIDR(runway.currentActualBalance)} saved</span>
              <span>{formatIDR(savings.marriageFundGoal)} target</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor={goalId} className="block text-[12px] font-medium text-[var(--muted)] mb-1">
                Goal amount
              </label>
              <CurrencyInput
                id={goalId}
                value={savings.marriageFundGoal}
                onChange={(val) =>
                  dispatch({ type: 'UPDATE_SAVINGS', patch: { marriageFundGoal: val } })
                }
              />
            </div>
            <div>
              <label htmlFor={startId} className="block text-[12px] font-medium text-[var(--muted)] mb-1">
                Start month
              </label>
              <input
                id={startId}
                type="month"
                value={savings.startMonth}
                onChange={(e) => {
                  if (e.target.value) {
                    dispatch({ type: 'UPDATE_SAVINGS', patch: { startMonth: e.target.value } });
                  }
                }}
                className="field num w-full text-[13px]"
              />
            </div>
            <div>
              <label htmlFor={targetId} className="block text-[12px] font-medium text-[var(--muted)] mb-1">
                Target wedding
              </label>
              <input
                id={targetId}
                type="month"
                value={savings.targetDate}
                onChange={(e) => {
                  if (e.target.value) {
                    dispatch({ type: 'UPDATE_SAVINGS', patch: { targetDate: e.target.value } });
                  }
                }}
                className="field num w-full text-[13px]"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Projected vs Actual Chart */}
      <section className="card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              Projected vs. Actual Balance
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
              Month-by-month accumulation across {runway.savingMonthsCount} saving months through{' '}
              {formatMonthLabel(savings.targetDate, 'long')} (net yield {runway.effectiveYield.netRatePct.toFixed(2)}% p.a.).
            </p>
          </div>
          <div className="num text-[14px] font-semibold text-[var(--text)]">
            Projected: {formatIDR(runway.projectedBalanceAtTarget)}
          </div>
        </div>
        <RunwayChart points={runway.points} goal={savings.marriageFundGoal} height={290} />
      </section>

      {/* Yield Simulator + Post-Marriage Stress Test */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <YieldSimulatorCard />
        <StressTestCard />
      </div>

      {/* Check-in Ledger */}
      <CheckInLedger
        onAdd={() => {
          setEditingEntry(null);
          setModalOpen(true);
        }}
        onEdit={(entry) => {
          setEditingEntry(entry);
          setModalOpen(true);
        }}
      />

      <CheckInModal
        open={modalOpen}
        editing={editingEntry}
        defaultMonth={lastMonth}
        defaultDeposit={Math.max(0, budget.monthlySurplus)}
        onSave={(entry) => dispatch({ type: 'UPSERT_CHECK_IN', entry })}
        onClose={() => {
          setModalOpen(false);
          setEditingEntry(null);
        }}
      />
    </div>
  );
}
