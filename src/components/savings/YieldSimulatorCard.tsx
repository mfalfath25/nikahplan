import { useId } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import type { YieldInstrument } from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR, formatPercent } from '../../utils/currency';
import { LPS_MAX_COVERAGE } from '../../utils/projections';
import { FormulaTooltip } from '../common/FormulaTooltip';

const PRESETS: {
  id: YieldInstrument;
  label: string;
  grossRate: number;
  applyTax: boolean;
  hint: string;
}[] = [
  { id: 'none', label: 'Cash (0%)', grossRate: 0, applyTax: false, hint: 'Checking account, no yield' },
  { id: 'rdpu', label: 'RDPU Money Market', grossRate: 5.0, applyTax: false, hint: 'Tax-final NAV (~4.5–5.5% net)' },
  { id: 'digital_bank', label: 'Digital Bank Deposit', grossRate: 6.0, applyTax: true, hint: 'Subject to 20% PPh Final' },
  { id: 'custom', label: 'Custom Rate', grossRate: 4.5, applyTax: false, hint: 'Set your own expected yield' },
];

export function YieldSimulatorCard() {
  const { state, dispatch, derived } = useNikahPlan();
  const { yieldConfig } = state.savings;
  const { runway } = derived;
  const eff = runway.effectiveYield;
  const rateId = useId();

  const selectInstrument = (instrument: YieldInstrument) => {
    const preset = PRESETS.find((p) => p.id === instrument);
    if (!preset) return;
    if (instrument === 'none') {
      dispatch({
        type: 'UPDATE_YIELD',
        patch: { instrument: 'none', grossAnnualRatePct: 0, applyDepositTax: false },
      });
    } else if (instrument === 'custom') {
      dispatch({ type: 'UPDATE_YIELD', patch: { instrument: 'custom', enabled: true } });
    } else {
      dispatch({
        type: 'UPDATE_YIELD',
        patch: {
          enabled: true,
          instrument,
          grossAnnualRatePct: preset.grossRate,
          applyDepositTax: preset.applyTax,
        },
      });
    }
  };

  return (
    <section className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              Parking Yield Simulator
            </h2>
            <FormulaTooltip
              label="Net vs. gross deposit yield"
              formula="Net Yield = Gross Rate × (1 − 20% PPh Final)"
              description="In Indonesia, bank deposit interest above Rp 7,5M balance is taxed 20% final. RDPU money market mutual fund returns are already net of tax inside NAV."
            />
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
            Low-risk parking options while accumulating your Marriage Fund.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--text)] cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={yieldConfig.enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_YIELD', patch: { enabled: e.target.checked } })
            }
            className="h-4 w-4 cursor-pointer"
          />
          <span>{yieldConfig.enabled ? 'On' : 'Off'}</span>
        </label>
      </div>

      {/* Instrument selector */}
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Savings instrument">
        {PRESETS.map((p) => {
          const selected = yieldConfig.instrument === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!yieldConfig.enabled && p.id !== 'none'}
              onClick={() => selectInstrument(p.id)}
              className={`rounded-[6px] border p-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                selected
                  ? 'border-[var(--text)] bg-[var(--active)]'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--raised)]'
              }`}
            >
              <div className="text-[13px] font-medium text-[var(--text)]">{p.label}</div>
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">{p.hint}</div>
            </button>
          );
        })}
      </div>

      {/* Rate slider & tax toggle */}
      <div className="space-y-3">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor={rateId} className="text-[13px] font-medium text-[var(--text)]">
              Gross annual return
            </label>
            <span className="num text-[13px] font-semibold text-[var(--text)]">
              {formatPercent(yieldConfig.grossAnnualRatePct, 2)} p.a.
            </span>
          </div>
          <input
            id={rateId}
            type="range"
            min={0}
            max={12}
            step={0.25}
            disabled={!yieldConfig.enabled || yieldConfig.instrument === 'none'}
            value={yieldConfig.grossAnnualRatePct}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_YIELD',
                patch: { grossAnnualRatePct: Number(e.target.value) },
              })
            }
            className="ledger-range disabled:opacity-50"
          />
        </div>

        <label className="flex items-start gap-2.5 text-[13px] cursor-pointer select-none">
          <input
            type="checkbox"
            disabled={!yieldConfig.enabled || yieldConfig.instrument === 'none'}
            checked={yieldConfig.applyDepositTax}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_YIELD', patch: { applyDepositTax: e.target.checked } })
            }
            className="mt-0.5 h-4 w-4 cursor-pointer"
          />
          <span>
            <span className="font-medium text-[var(--text)]">
              Apply 20% deposit interest tax (PPh Final)
            </span>
            <span className="block text-[12px] text-[var(--muted)]">
              Enable for digital bank savings/deposits. Leave off for RDPU funds.
            </span>
          </span>
        </label>
      </div>

      {/* LPS Threshold note */}
      <div
        className={`flex items-start gap-2 rounded-[6px] border px-3 py-2.5 text-[12px] ${
          eff.exceedsLpsRate
            ? 'border-[var(--warn-border)] bg-[var(--pill-warn-bg)] text-[var(--pill-warn-ink)]'
            : 'border-[var(--border)] bg-[var(--raised)] text-[var(--muted)]'
        }`}
      >
        {eff.exceedsLpsRate ? (
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <p className="m-0 leading-relaxed">
          {eff.exceedsLpsRate ? (
            <>
              <strong className="font-semibold">Above LPS guarantee rate.</strong> Bank deposits
              offering above{' '}
              <span className="num font-semibold">{formatPercent(yieldConfig.lpsRateCapPct, 2)}</span>{' '}
              are not covered by LPS (even below {formatIDR(LPS_MAX_COVERAGE, { compact: true })}{' '}
              per bank). Consider RDPU or splitting balances carefully.
            </>
          ) : (
            <>
              <strong className="font-medium text-[var(--text)]">LPS guarantee note:</strong>{' '}
              Indonesian bank deposits are insured up to {formatIDR(LPS_MAX_COVERAGE, { compact: true })}{' '}
              per depositor per bank at or below the indicative LPS TBP rate (
              <span className="num">{formatPercent(yieldConfig.lpsRateCapPct, 2)}</span>). RDPU is
              an OJK-regulated mutual fund (not LPS-insured).
            </>
          )}
        </p>
      </div>

      {/* Output summary */}
      <dl className="m-0 well p-3.5 grid grid-cols-2 gap-3 text-[13px]">
        <div>
          <dt className="text-[12px] text-[var(--muted)]">Effective net rate</dt>
          <dd className="m-0 mt-0.5 num text-[18px] font-bold text-[var(--data-primary)]">
            {formatPercent(eff.netRatePct, 2)}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-[var(--muted)]">Est. yield by wedding</dt>
          <dd className="m-0 mt-0.5 num text-[18px] font-bold text-[var(--positive)]">
            +{formatIDR(runway.estimatedYieldAtTarget)}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-[var(--muted)]">Principal logged to date</dt>
          <dd className="m-0 mt-0.5 num font-semibold text-[var(--text)]">
            {formatIDR(runway.totalPrincipalLogged)}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-[var(--muted)]">Projected total at target</dt>
          <dd className="m-0 mt-0.5 num font-semibold text-[var(--text)]">
            {formatIDR(runway.projectedBalanceAtTarget)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
