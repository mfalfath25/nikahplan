import { useId } from 'react';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR } from '../../utils/currency';

export function WorkdayFoodCalc() {
  const { state, dispatch, derived } = useNikahPlan();
  const { workdayFood } = state;
  const priceId = useId();
  const mealsId = useId();
  const daysId = useId();
  const weeksId = useId();

  return (
    <div className="well mt-2 p-3 border border-[var(--border)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <span className="text-[12px] font-medium text-[var(--text)]">
          Workday Food auto-calculator
        </span>
        <span className="num text-[12px] font-semibold text-[var(--data-primary)]">
          {formatIDR(workdayFood.pricePerMeal)} × {workdayFood.mealsPerDay} × {workdayFood.daysPerWeek} × {workdayFood.weeksPerMonth} = {formatIDR(derived.budget.workdayFoodMonthly)}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label htmlFor={priceId} className="block text-[11px] text-[var(--muted)] mb-1">
            Per meal (Rp)
          </label>
          <input
            id={priceId}
            type="number"
            min={0}
            step={1000}
            value={workdayFood.pricePerMeal}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_WORKDAY_FOOD',
                patch: { pricePerMeal: Math.max(0, Number(e.target.value) || 0) },
              })
            }
            className="field num h-8 w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor={mealsId} className="block text-[11px] text-[var(--muted)] mb-1">
            Meals / day
          </label>
          <input
            id={mealsId}
            type="number"
            min={0}
            max={10}
            step={1}
            value={workdayFood.mealsPerDay}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_WORKDAY_FOOD',
                patch: { mealsPerDay: Math.min(10, Math.max(0, Number(e.target.value) || 0)) },
              })
            }
            className="field num h-8 w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor={daysId} className="block text-[11px] text-[var(--muted)] mb-1">
            Days / week
          </label>
          <input
            id={daysId}
            type="number"
            min={0}
            max={7}
            step={1}
            value={workdayFood.daysPerWeek}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_WORKDAY_FOOD',
                patch: { daysPerWeek: Math.min(7, Math.max(0, Number(e.target.value) || 0)) },
              })
            }
            className="field num h-8 w-full text-[13px]"
          />
        </div>
        <div>
          <label htmlFor={weeksId} className="block text-[11px] text-[var(--muted)] mb-1">
            Weeks / month
          </label>
          <input
            id={weeksId}
            type="number"
            min={0}
            max={6}
            step={0.5}
            value={workdayFood.weeksPerMonth}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_WORKDAY_FOOD',
                patch: { weeksPerMonth: Math.min(6, Math.max(0, Number(e.target.value) || 0)) },
              })
            }
            className="field num h-8 w-full text-[13px]"
          />
        </div>
      </div>
    </div>
  );
}
