import { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BUDGET_CATEGORY_LABELS,
  MONTH_NAMES_LONG,
  type BudgetCategory,
  type BudgetItem,
} from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { exportToCsv, formatIDR, formatPercent } from '../../utils/currency';
import { CurrencyInput } from '../common/CurrencyInput';
import { FormulaTooltip } from '../common/FormulaTooltip';
import { SortableHeader, type SortDirection } from '../common/SortableHeader';
import { BudgetItemModal } from './BudgetItemModal';
import { WorkdayFoodCalc } from './WorkdayFoodCalc';

type BudgetSortKey = 'name' | 'category' | 'amount' | 'share';

export function MonthlyBudgetTab() {
  const { state, dispatch, derived } = useNikahPlan();
  const { budget } = derived;
  const { income } = state;

  const [categoryFilter, setCategoryFilter] = useState<'all' | BudgetCategory>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<BudgetSortKey>('category');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [showFoodCalc, setShowFoodCalc] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  // Side income quick form
  const [sideName, setSideName] = useState('');
  const [sideAmount, setSideAmount] = useState(0);
  const [sideFreq, setSideFreq] = useState<'monthly' | 'annual'>('monthly');

  const salaryId = useId();
  const thrId = useId();
  const thrMonthId = useId();
  const thrSplitId = useId();

  const handleSort = (key: BudgetSortKey) => {
    const nextDir: SortDirection =
      sortKey === key ? (sortDir === 'asc' ? 'desc' : 'asc') : key === 'amount' || key === 'share' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(nextDir);
    setSortAnnouncement(`Sorted by ${key}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`);
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = budget.resolvedItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !BUDGET_CATEGORY_LABELS[item.category].toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const factor = sortDir === 'asc' ? 1 : -1;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    return [...list].sort((a, b) => {
      if (sortKey === 'amount' || sortKey === 'share') return factor * (a.amount - b.amount);
      if (sortKey === 'category') return factor * collator.compare(BUDGET_CATEGORY_LABELS[a.category], BUDGET_CATEGORY_LABELS[b.category]);
      return factor * collator.compare(a.name, b.name);
    });
  }, [budget.resolvedItems, categoryFilter, search, sortKey, sortDir]);

  const filteredTotal = filteredItems.reduce((s, i) => s + i.amount, 0);

  const handleExportCsv = () => {
    exportToCsv(
      'nikahplan-monthly-budget.csv',
      ['Item', 'Category', 'Monthly Amount (IDR)', '% of Regular Income'],
      filteredItems.map((i) => [
        i.name,
        BUDGET_CATEGORY_LABELS[i.category],
        i.amount,
        budget.regularMonthlyIncome > 0
          ? ((i.amount / budget.regularMonthlyIncome) * 100).toFixed(1)
          : '0.0',
      ]),
    );
  };

  const handleAddSideIncome = () => {
    const trimmed = sideName.trim();
    if (!trimmed || sideAmount <= 0) return;
    dispatch({
      type: 'ADD_SIDE_INCOME',
      item: {
        id: `si-${Date.now().toString(36)}`,
        name: trimmed,
        amount: sideAmount,
        frequency: sideFreq,
      },
    });
    setSideName('');
    setSideAmount(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-1">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)] m-0">
            Monthly Budget
          </h1>
          <p className="mt-1 text-[14px] text-[var(--muted)] m-0">
            13-month income setup and payday partitioning across recurring bills, living costs, and sinking fund.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportCsv} className="btn btn-secondary">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="btn btn-primary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add budget item
          </button>
        </div>
      </div>

      {/* Real-time over-allocation warning */}
      {budget.isOverAllocated && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[8px] border border-[var(--negative)] bg-[var(--pill-neg-bg)] px-4 py-3 text-[13px] text-[var(--pill-neg-ink)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="font-semibold">
              Monthly allocations exceed regular income by{' '}
              <span className="num">{formatIDR(budget.overAllocationAmount)}</span>.
            </strong>{' '}
            Reduce monthly spending or add recurring side income so you do not rely on THR to cover regular months.
          </div>
        </div>
      )}

      {/* Income Setup Card (13-Month Model) */}
      <section className="card p-5">
        <h2 className="text-[16px] font-semibold text-[var(--text)] m-0 mb-4">
          Income Setup (13-Month Model)
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Salary, THR, Split */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={salaryId} className="block text-[13px] font-medium mb-1">
                  Regular monthly net salary
                </label>
                <CurrencyInput
                  id={salaryId}
                  value={income.monthlyNetSalary}
                  onChange={(val) =>
                    dispatch({ type: 'UPDATE_INCOME', patch: { monthlyNetSalary: val } })
                  }
                />
              </div>

              <div>
                <label htmlFor={thrId} className="block text-[13px] font-medium mb-1">
                  Annual THR / bonus
                </label>
                <CurrencyInput
                  id={thrId}
                  value={income.annualThr}
                  onChange={(val) =>
                    dispatch({ type: 'UPDATE_INCOME', patch: { annualThr: val } })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label htmlFor={thrMonthId} className="block text-[13px] font-medium mb-1">
                  THR payout month
                </label>
                <select
                  id={thrMonthId}
                  value={income.thrPayoutMonth}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_INCOME',
                      patch: { thrPayoutMonth: Number(e.target.value) },
                    })
                  }
                  className="field w-full"
                >
                  {MONTH_NAMES_LONG.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-7">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor={thrSplitId} className="text-[13px] font-medium">
                    THR split to Marriage Fund
                  </label>
                  <span className="num text-[12px] font-semibold text-[var(--data-primary)]">
                    {income.thrMarriageSplitPct}% / {100 - income.thrMarriageSplitPct}%
                  </span>
                </div>
                <input
                  id={thrSplitId}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={income.thrMarriageSplitPct}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_INCOME',
                      patch: { thrMarriageSplitPct: Number(e.target.value) },
                    })
                  }
                  className="ledger-range"
                />
                <div className="mt-1 flex items-center justify-between text-[12px] text-[var(--muted)] num">
                  <span>Marriage: {formatIDR(budget.thrToMarriageFund)}</span>
                  <span>Lebaran: {formatIDR(budget.thrToHoliday)}</span>
                </div>
              </div>
            </div>

            {/* Side Income Entries */}
            <div className="border-t border-[var(--rule)] pt-3">
              <div className="text-[13px] font-medium text-[var(--text)] mb-2">
                Optional side income
              </div>
              {income.sideIncomes.length > 0 && (
                <ul className="m-0 mb-2 p-0 list-none divide-y divide-[var(--rule)]">
                  {income.sideIncomes.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2 py-1.5 text-[13px]">
                      <div className="min-w-0 truncate">
                        <span className="text-[var(--text)]">{s.name}</span>
                        <span className="ml-2 text-[11px] text-[var(--faint)] capitalize">
                          ({s.frequency})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="num font-medium text-[var(--positive)]">
                          +{formatIDR(s.amount)}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${s.name}`}
                          onClick={() => dispatch({ type: 'DELETE_SIDE_INCOME', id: s.id })}
                          className="btn btn-ghost h-7 w-7 p-0 text-[var(--faint)] hover:text-[var(--negative)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Freelance, bonus, dividend..."
                  value={sideName}
                  onChange={(e) => setSideName(e.target.value)}
                  aria-label="Side income name"
                  className="field sm:col-span-5 text-[13px]"
                />
                <CurrencyInput
                  value={sideAmount}
                  onChange={setSideAmount}
                  ariaLabel="Side income amount"
                  className="sm:col-span-3"
                />
                <select
                  value={sideFreq}
                  onChange={(e) => setSideFreq(e.target.value as 'monthly' | 'annual')}
                  aria-label="Side income frequency"
                  className="field sm:col-span-2 text-[13px]"
                >
                  <option value="monthly">Monthly</option>
                  <option value="annual">Annual</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddSideIncome}
                  disabled={!sideName.trim() || sideAmount <= 0}
                  className="btn btn-secondary sm:col-span-2 disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Right: Summary Well */}
          <dl className="lg:col-span-5 m-0 well p-4 flex flex-col justify-between gap-2.5 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--muted)]">Regular monthly income</dt>
              <dd className="m-0 num font-semibold text-[var(--text)]">
                {formatIDR(budget.regularMonthlyIncome)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--muted)]">Total monthly allocations</dt>
              <dd className="m-0 num font-medium text-[var(--text)]">
                {formatIDR(budget.totalMonthlyAllocations)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
              <dt className="font-medium text-[var(--text)]">Monthly surplus (regular)</dt>
              <dd
                className={`m-0 num text-[18px] font-bold ${
                  budget.monthlySurplus < 0 ? 'text-[var(--negative)]' : 'text-[var(--positive)]'
                }`}
              >
                {formatIDR(budget.monthlySurplus, { signed: true })}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--muted)]">Regular savings rate</dt>
              <dd className="m-0 num font-medium text-[var(--text)]">
                {formatPercent(budget.regularSavingsRatePct)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
              <dt className="flex items-center gap-1 text-[var(--muted)]">
                Annualized 13-mo avg
                <FormulaTooltip
                  label="13-month average vs. regular"
                  formula="(12 × Regular + THR + Annual Side) ÷ 12"
                  description="Your effective monthly income smoothed across 12 months. Use regular monthly income for fixed bills so cashflow stays safe between THR payouts."
                />
              </dt>
              <dd className="m-0 num font-semibold text-[var(--text)]">
                {formatIDR(budget.annualizedMonthlyIncome)}/mo
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--muted)]">Annual Marriage Savings (incl. THR)</dt>
              <dd className="m-0 num font-semibold text-[var(--data-primary)]">
                {formatIDR(budget.annualMarriageSavings)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[var(--muted)]">Annualized savings rate</dt>
              <dd className="m-0 num text-[var(--text)]">
                {formatPercent(budget.annualizedSavingsRatePct)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Categorized Payday Partitioning Table */}
      <section className="card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border)] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              Payday Partitioning &amp; Line Items
            </h2>
            <span className="num text-[12px] text-[var(--muted)]">
              {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'} · {formatIDR(filteredTotal)}/mo
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by category">
              {(['all', 'bills', 'living', 'sinking', 'flex'] as const).map((cat) => {
                const active = categoryFilter === cat;
                const label = cat === 'all' ? 'All' : BUDGET_CATEGORY_LABELS[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`h-8 rounded-[6px] px-2.5 text-[12px] font-medium cursor-pointer border transition-colors ${
                      active
                        ? 'bg-[var(--active)] text-[var(--text)] border-[var(--control)]'
                        : 'bg-transparent text-[var(--muted)] border-transparent hover:bg-[var(--raised)] hover:text-[var(--text)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-[220px]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--faint)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search budget items..."
                aria-label="Search budget items"
                className="field h-8 w-full pl-8 text-[13px]"
              />
            </div>
          </div>
        </div>

        <div role="status" className="sr-only">
          {sortAnnouncement}
        </div>

        <div tabIndex={0} role="region" aria-label="Monthly budget items" className="table-scroll">
          <table className="ledger-table min-w-[680px]">
            <thead>
              <tr>
                <SortableHeader label="Line item" sortKey="name" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                <SortableHeader label="Category" sortKey="category" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                <th scope="col" className="w-[220px]">Adjust slider</th>
                <SortableHeader label="Monthly amount" sortKey="amount" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <SortableHeader label="% Income" sortKey="share" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <th scope="col" className="w-[84px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-[var(--muted)] py-8">
                    No budget items match your filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const pct =
                    budget.regularMonthlyIncome > 0
                      ? (item.amount / budget.regularMonthlyIncome) * 100
                      : 0;
                  return (
                    <tr key={item.id}>
                      <th scope="row" className="font-medium text-[var(--text)]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{item.name}</span>
                          {item.isWorkdayFood && (
                            <button
                              type="button"
                              onClick={() => setShowFoodCalc((s) => !s)}
                              className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--raised)] border border-[var(--border)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                            >
                              <Calculator className="h-3 w-3" aria-hidden="true" />
                              {showFoodCalc ? 'Hide calc' : 'Calculator'}
                            </button>
                          )}
                        </div>
                        {item.isWorkdayFood && showFoodCalc && <WorkdayFoodCalc />}
                      </th>
                      <td className="text-[var(--muted)] whitespace-nowrap">
                        {BUDGET_CATEGORY_LABELS[item.category]}
                      </td>
                      <td>
                        {item.isWorkdayFood ? (
                          <span className="text-[12px] text-[var(--faint)]">
                            Auto-derived from meal formula
                          </span>
                        ) : (
                          <input
                            type="range"
                            aria-label={`${item.name} monthly slider`}
                            min={0}
                            max={Math.max(item.sliderMax, item.amount)}
                            step={50_000}
                            value={item.amount}
                            onChange={(e) =>
                              dispatch({
                                type: 'UPDATE_BUDGET_ITEM',
                                id: item.id,
                                patch: { amount: Number(e.target.value) },
                              })
                            }
                            className="ledger-range"
                          />
                        )}
                      </td>
                      <td className="num">
                        {item.isWorkdayFood ? (
                          <span className="font-semibold text-[var(--text)]">
                            {formatIDR(item.amount)}
                          </span>
                        ) : (
                          <CurrencyInput
                            value={item.amount}
                            ariaLabel={`${item.name} amount`}
                            onChange={(val) =>
                              dispatch({
                                type: 'UPDATE_BUDGET_ITEM',
                                id: item.id,
                                patch: {
                                  amount: val,
                                  sliderMax: Math.max(item.sliderMax, val),
                                },
                              })
                            }
                            className="w-[140px] ml-auto"
                          />
                        )}
                      </td>
                      <td className="num text-[var(--muted)]">{formatPercent(pct)}</td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => {
                              setEditingItem(item);
                              setModalOpen(true);
                            }}
                            className="btn btn-ghost h-8 w-8 p-0"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          {!item.isWorkdayFood && (
                            <button
                              type="button"
                              aria-label={`Delete ${item.name}`}
                              onClick={() =>
                                dispatch({ type: 'DELETE_BUDGET_ITEM', id: item.id })
                              }
                              className="btn btn-ghost h-8 w-8 p-0 hover:text-[var(--negative)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={3} className="text-[var(--text)]">
                  Total shown ({filteredItems.length} item{filteredItems.length === 1 ? '' : 's'})
                </th>
                <td className="num text-[var(--text)]">{formatIDR(filteredTotal)}</td>
                <td className="num text-[var(--muted)]">
                  {formatPercent(
                    budget.regularMonthlyIncome > 0
                      ? (filteredTotal / budget.regularMonthlyIncome) * 100
                      : 0,
                  )}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <BudgetItemModal
        open={modalOpen}
        editing={editingItem}
        onSave={(item) => {
          if (editingItem) {
            dispatch({ type: 'UPDATE_BUDGET_ITEM', id: item.id, patch: item });
          } else {
            dispatch({ type: 'ADD_BUDGET_ITEM', item });
          }
        }}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
      />
    </div>
  );
}
