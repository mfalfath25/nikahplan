import { MONTH_NAMES_SHORT } from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR } from '../../utils/currency';
import { FormulaTooltip } from '../common/FormulaTooltip';

export function PaydayStrip() {
  const { state, derived } = useNikahPlan();
  const { budget } = derived;
  const thrMonth = state.income.thrPayoutMonth; // 1–12
  const regularIncome = budget.regularMonthlyIncome;
  const regularSurplus = Math.max(0, budget.monthlySurplus);
  const thrMarriage = budget.thrToMarriageFund;
  const thrHoliday = budget.thrToHoliday;
  const thrLabel = MONTH_NAMES_SHORT[thrMonth - 1] ?? 'Mar';

  const maxSlotValue = Math.max(1, regularIncome + budget.annualThr);

  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              13-Month Payday &amp; THR Map
            </h2>
            <FormulaTooltip
              label="Annualized 13-month average"
              formula="(Monthly Income × 12 + Annual THR + Annual Side Income) ÷ 12"
              description="Shows your true monthly average including THR. Budget everyday expenses against regular monthly income only so you never overspend waiting for THR."
            />
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
            12 regular paydays plus THR payout in {thrLabel} ({state.income.thrMarriageSplitPct}% to Marriage Fund).
          </p>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-[12px] text-[var(--muted)]">Annualized monthly average</div>
          <div className="num text-[18px] font-semibold text-[var(--text)]">
            {formatIDR(budget.annualizedMonthlyIncome)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-8">
          <div
            className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-[116px] pt-2"
            role="img"
            aria-label={`12 monthly paydays of ${formatIDR(regularIncome)} plus THR payout of ${formatIDR(budget.annualThr)} in ${thrLabel}`}
          >
            {MONTH_NAMES_SHORT.map((name, i) => {
              const monthNum = i + 1;
              const isThr = monthNum === thrMonth;
              const spendHeight =
                regularIncome > 0
                  ? Math.round((Math.min(budget.totalMonthlyAllocations, regularIncome) / maxSlotValue) * 100)
                  : 0;
              const saveHeight =
                regularSurplus > 0
                  ? Math.round((regularSurplus / maxSlotValue) * 100)
                  : 0;
              const thrSaveHeight = isThr
                ? Math.round((thrMarriage / maxSlotValue) * 100)
                : 0;
              const thrHolHeight = isThr
                ? Math.round((thrHoliday / maxSlotValue) * 100)
                : 0;

              return (
                <div key={name} className="flex flex-col items-center justify-end h-full min-w-0">
                  <div
                    className="w-full max-w-[34px] flex flex-col-reverse overflow-hidden rounded-t-[3px] bg-[var(--raised)]"
                    style={{ height: '86px' }}
                    title={
                      isThr
                        ? `${name}: Regular ${formatIDR(regularIncome)} + THR ${formatIDR(budget.annualThr)} (${formatIDR(thrMarriage)} to Marriage Fund)`
                        : `${name}: Regular ${formatIDR(regularIncome)} (${formatIDR(regularSurplus)} surplus)`
                    }
                  >
                    <div
                      style={{ height: `${spendHeight}%`, background: 'var(--border)' }}
                      className="w-full"
                    />
                    <div
                      style={{ height: `${saveHeight}%`, background: 'var(--data-primary)' }}
                      className="w-full"
                    />
                    {isThr && thrSaveHeight > 0 && (
                      <div
                        style={{
                          height: `${thrSaveHeight}%`,
                          background: 'var(--primary-bg)',
                        }}
                        className="w-full border-t border-[var(--surface)]"
                      />
                    )}
                    {isThr && thrHolHeight > 0 && (
                      <div
                        style={{
                          height: `${thrHolHeight}%`,
                          background: 'var(--data-secondary)',
                        }}
                        className="w-full border-t border-[var(--surface)]"
                      />
                    )}
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] leading-none ${
                      isThr ? 'font-semibold text-[var(--text)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {name.slice(0, 1)}
                    <span className="hidden sm:inline">{name.slice(1)}</span>
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--border)]" />
              Living &amp; buffers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--data-primary)]" />
              Monthly surplus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--primary-bg)]" />
              THR to Marriage Fund
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--data-secondary)]" />
              THR Lebaran / holiday
            </span>
          </div>
        </div>

        <dl className="lg:col-span-4 m-0 well p-3.5 space-y-2 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[var(--muted)]">Annual net income (13 mo)</dt>
            <dd className="m-0 num font-semibold text-[var(--text)]">
              {formatIDR(budget.annualTotalNetIncome)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[var(--muted)]">THR to Marriage Fund</dt>
            <dd className="m-0 num font-medium text-[var(--data-primary)]">
              {formatIDR(thrMarriage)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[var(--muted)]">THR for Lebaran / holiday</dt>
            <dd className="m-0 num text-[var(--text)]">{formatIDR(thrHoliday)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
            <dt className="text-[var(--muted)]">Annualized savings rate</dt>
            <dd className="m-0 num font-semibold text-[var(--text)]">
              {budget.annualizedSavingsRatePct.toFixed(1)}%
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
