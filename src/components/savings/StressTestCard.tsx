import { useId } from 'react';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR } from '../../utils/currency';
import { CurrencyInput } from '../common/CurrencyInput';
import { FormulaTooltip } from '../common/FormulaTooltip';
import { StatusBadge } from '../common/StatusBadge';

export function StressTestCard({ compact = false }: { compact?: boolean }) {
  const { state, dispatch, derived } = useNikahPlan();
  const { stressTest } = state;
  const { stress } = derived;
  const expenseId = useId();
  const partnerId = useId();

  const healthBadge =
    stress.healthLevel === 'healthy'
      ? { tone: 'positive' as const, label: 'Healthy buffer' }
      : stress.healthLevel === 'tight'
        ? { tone: 'warning' as const, label: 'Tight buffer' }
        : stress.healthLevel === 'critical'
          ? { tone: 'negative' as const, label: 'Critical (< 3 mo)' }
          : { tone: 'neutral' as const, label: 'Set expense' };

  const activeRunway = stressTest.enabled
    ? stress.emergencyRunwayMonths
    : stress.baselineEmergencyRunwayMonths;

  const runwayDisplay =
    activeRunway === null ? '—' : `${activeRunway.toFixed(1)} mo`;

  const runwayWidth =
    activeRunway === null ? 0 : Math.min(100, Math.max(0, (activeRunway / 12) * 100));

  return (
    <section className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              Post-Marriage Stress Test
            </h2>
            <FormulaTooltip
              label="Emergency runway formula"
              formula="(Emergency Fund − Wedding Shortfall) ÷ Household Expense"
              description="If projected wedding savings cover all remaining vendor bills, your emergency pool stays 100% intact. Any shortfall reduces it before dividing by monthly post-wedding expenses."
            />
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
            Preview emergency runway after wedding costs clear.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text)] cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={stressTest.enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_STRESS_TEST', patch: { enabled: e.target.checked } })
            }
            className="h-4 w-4 cursor-pointer"
          />
          <span>{stressTest.enabled ? 'On' : 'Off'}</span>
        </label>
      </div>

      {/* Key runway summary */}
      <div className="well p-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-[12px] text-[var(--muted)]">
              {stressTest.enabled ? 'Post-wedding emergency runway' : 'Current emergency runway (pre-wedding)'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="num text-[24px] font-bold text-[var(--text)]">
                {runwayDisplay}
              </span>
              <span className="num text-[12px] text-[var(--muted)]">
                of 12 mo benchmark
              </span>
            </div>
          </div>
          <StatusBadge tone={healthBadge.tone}>{healthBadge.label}</StatusBadge>
        </div>

        <div className="mt-3 h-2 w-full rounded-full bg-[var(--border)] overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-150"
            style={{
              width: `${runwayWidth}%`,
              background:
                stress.healthLevel === 'critical'
                  ? 'var(--negative)'
                  : stress.healthLevel === 'tight'
                    ? 'var(--warning)'
                    : 'var(--data-primary)',
            }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--faint)] num">
          <span>0 mo</span>
          <span>6 mo target</span>
          <span>12+ mo</span>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={expenseId} className="text-[13px] font-medium text-[var(--text)]">
              Post-wedding household / mo
            </label>
            <span className="num text-[12px] text-[var(--muted)]">
              {formatIDR(stressTest.postMarriageMonthlyExpense)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              aria-label="Post-wedding monthly household expense slider"
              min={0}
              max={20_000_000}
              step={250_000}
              value={Math.min(20_000_000, stressTest.postMarriageMonthlyExpense)}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_STRESS_TEST',
                  patch: { postMarriageMonthlyExpense: Number(e.target.value) },
                })
              }
              className="ledger-range flex-1"
            />
            <CurrencyInput
              id={expenseId}
              value={stressTest.postMarriageMonthlyExpense}
              onChange={(val) =>
                dispatch({
                  type: 'UPDATE_STRESS_TEST',
                  patch: { postMarriageMonthlyExpense: val },
                })
              }
              className="w-[148px] shrink-0"
            />
          </div>
        </div>

        {!compact && (
          <div className="sm:col-span-2">
            <label
              htmlFor={partnerId}
              className="mb-1 block text-[13px] font-medium text-[var(--text)]"
            >
              Partner monthly net income (optional)
            </label>
            <CurrencyInput
              id={partnerId}
              value={stressTest.partnerMonthlyIncome}
              onChange={(val) =>
                dispatch({
                  type: 'UPDATE_STRESS_TEST',
                  patch: { partnerMonthlyIncome: val },
                })
              }
            />
          </div>
        )}
      </div>

      {/* Breakdown rows */}
      <dl className="m-0 divide-y divide-[var(--rule)] border-t border-[var(--rule)] text-[13px]">
        <div className="flex items-center justify-between py-2 gap-2">
          <dt className="text-[var(--muted)]">Wedding shortfall drawn from emergency</dt>
          <dd
            className={`m-0 num font-medium ${
              stress.weddingSpilloverToEmergency > 0 ? 'text-[var(--negative)]' : 'text-[var(--text)]'
            }`}
          >
            {stress.weddingSpilloverToEmergency > 0
              ? `-${formatIDR(stress.weddingSpilloverToEmergency)}`
              : formatIDR(0)}
          </dd>
        </div>
        <div className="flex items-center justify-between py-2 gap-2">
          <dt className="text-[var(--muted)]">Emergency fund remaining</dt>
          <dd className="m-0 num font-semibold text-[var(--text)]">
            {formatIDR(stress.emergencyRemainingAfterWedding)}
          </dd>
        </div>
        {stress.weddingLeftoverToEmergency > 0 && (
          <div className="flex items-center justify-between py-2 gap-2">
            <dt className="text-[var(--muted)]">Projected wedding surplus</dt>
            <dd className="m-0 num font-medium text-[var(--positive)]">
              +{formatIDR(stress.weddingLeftoverToEmergency)}
            </dd>
          </div>
        )}
        <div className="flex items-center justify-between py-2 gap-2">
          <dt className="text-[var(--muted)]">Post-marriage monthly net cashflow</dt>
          <dd
            className={`m-0 num font-semibold ${
              stress.postMarriageMonthlyNet < 0 ? 'text-[var(--negative)]' : 'text-[var(--positive)]'
            }`}
          >
            {formatIDR(stress.postMarriageMonthlyNet, { signed: true })}
          </dd>
        </div>
      </dl>
    </section>
  );
}
