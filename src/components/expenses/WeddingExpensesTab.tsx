import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import {
  PAYMENT_STATUS_LABELS,
  WEDDING_CATEGORY_LABELS,
  type PaymentStatus,
  type WeddingCategory,
  type WeddingExpenseItem,
} from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { exportToCsv, formatDateShort, formatIDR } from '../../utils/currency';
import { getEffectiveCost, getRemainingCost } from '../../utils/projections';
import { FormulaTooltip } from '../common/FormulaTooltip';
import { SortableHeader, type SortDirection } from '../common/SortableHeader';
import { StatusBadge } from '../common/StatusBadge';
import { ExpenseItemModal } from './ExpenseItemModal';

type ExpenseSortKey =
  | 'name'
  | 'estimated'
  | 'quote'
  | 'paid'
  | 'remaining'
  | 'dueDate'
  | 'status';

export function WeddingExpensesTab() {
  const { state, dispatch, derived } = useNikahPlan();
  const { wedding, runway } = derived;

  const [categoryFilter, setCategoryFilter] = useState<'all' | WeddingCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<ExpenseSortKey>('dueDate');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WeddingExpenseItem | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const handleSort = (key: ExpenseSortKey) => {
    const numericKey = key === 'estimated' || key === 'quote' || key === 'paid' || key === 'remaining';
    const nextDir: SortDirection =
      sortKey === key ? (sortDir === 'asc' ? 'desc' : 'asc') : numericKey ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(nextDir);
    setAnnouncement(`Sorted expenses by ${key}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`);
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.expenses.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.vendorName.toLowerCase().includes(q) &&
        !item.vendorContact.toLowerCase().includes(q) &&
        !WEDDING_CATEGORY_LABELS[item.category].toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const factor = sortDir === 'asc' ? 1 : -1;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'estimated':
          return factor * (a.estimatedCost - b.estimatedCost);
        case 'quote':
          return factor * (a.actualQuote - b.actualQuote);
        case 'paid':
          return factor * (a.amountPaid - b.amountPaid);
        case 'remaining':
          return factor * (getRemainingCost(a) - getRemainingCost(b));
        case 'dueDate':
          return factor * a.dueDate.localeCompare(b.dueDate);
        case 'status':
          return factor * collator.compare(a.status, b.status);
        default:
          return factor * collator.compare(a.name, b.name);
      }
    });
  }, [state.expenses, categoryFilter, statusFilter, search, sortKey, sortDir]);

  const sumEst = rows.reduce((s, r) => s + r.estimatedCost, 0);
  const sumQuote = rows.reduce((s, r) => s + r.actualQuote, 0);
  const sumPaid = rows.reduce((s, r) => s + r.amountPaid, 0);
  const sumRem = rows.reduce((s, r) => s + getRemainingCost(r), 0);

  const handleExportCsv = () => {
    exportToCsv(
      'nikahplan-wedding-expenses.csv',
      ['Item', 'Category', 'Estimated (IDR)', 'Actual Quote (IDR)', 'Effective Cost (IDR)', 'Paid (IDR)', 'Remaining (IDR)', 'Due Date', 'Vendor', 'Contact', 'Status'],
      rows.map((r) => [
        r.name,
        WEDDING_CATEGORY_LABELS[r.category],
        r.estimatedCost,
        r.actualQuote,
        getEffectiveCost(r),
        r.amountPaid,
        getRemainingCost(r),
        r.dueDate,
        r.vendorName,
        r.vendorContact,
        PAYMENT_STATUS_LABELS[r.status],
      ]),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-1">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)] m-0">
            Wedding Expenses
          </h1>
          <p className="mt-1 text-[14px] text-[var(--muted)] m-0">
            Checklist, vendor quotes, down payments, and remaining cash needed across all categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: 'RECALC_CONTINGENCY' })}
            className="btn btn-secondary"
            title="Update Contingency item to 10% of all other wedding costs"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Recalc 10% contingency
          </button>
          <button type="button" onClick={handleExportCsv} className="btn btn-secondary">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="btn btn-primary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add expense
          </button>
        </div>
      </div>

      {/* Roll-up KPI strip */}
      <section className="card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)] overflow-hidden">
        <div className="p-5 border-r border-[var(--border)] lg:border-r-0">
          <div className="flex items-center gap-1 text-[12px] font-medium text-[var(--muted)]">
            Total effective cost
            <FormulaTooltip
              label="Effective cost rule"
              formula="Actual Quote (if > 0), else Estimated Cost"
              description="Uses vendor quotes once locked in, falling back to your initial estimate for unquoted items."
            />
          </div>
          <div className="mt-2 num text-[22px] sm:text-[24px] font-bold text-[var(--text)]">
            {formatIDR(wedding.totalEffective)}
          </div>
          <div className="mt-1 num text-[12px] text-[var(--muted)]">
            Estimated: {formatIDR(wedding.totalEstimated)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-[12px] font-medium text-[var(--muted)]">
            Marriage Fund target
          </div>
          <div className="mt-2 num text-[22px] sm:text-[24px] font-bold text-[var(--text)]">
            {formatIDR(state.savings.marriageFundGoal)}
          </div>
          <div
            className={`mt-1 num text-[12px] font-medium ${
              wedding.goalVariance > 0 ? 'text-[var(--negative)]' : 'text-[var(--positive)]'
            }`}
          >
            {wedding.goalVariance > 0
              ? `${formatIDR(wedding.goalVariance)} over target`
              : `${formatIDR(Math.abs(wedding.goalVariance))} under target`}
          </div>
        </div>

        <div className="p-5 border-r border-[var(--border)] lg:border-r-0">
          <div className="text-[12px] font-medium text-[var(--muted)]">
            Paid to vendors (DP)
          </div>
          <div className="mt-2 num text-[22px] sm:text-[24px] font-bold text-[var(--text)]">
            {formatIDR(wedding.totalPaid)}
          </div>
          <div className="mt-1 num text-[12px] text-[var(--muted)]">
            {wedding.paidPct.toFixed(1)}% of effective cost
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-1 text-[12px] font-medium text-[var(--muted)]">
            Cash still needed
            <FormulaTooltip
              label="Cash still needed formula"
              formula="max(0, Remaining Unpaid Bills − Current Marriage Fund)"
              description="Current Marriage Fund is cash held right now for upcoming bills; already-paid DPs are excluded from remaining bills so nothing is double-counted."
            />
          </div>
          <div className="mt-2 num text-[22px] sm:text-[24px] font-bold text-[var(--data-primary)]">
            {formatIDR(wedding.cashStillNeededNow)}
          </div>
          <div className="mt-1 num text-[12px] text-[var(--muted)]">
            {formatIDR(wedding.totalRemaining)} unpaid − {formatIDR(runway.currentActualBalance)} held
          </div>
        </div>
      </section>

      {/* Filter & Table Card */}
      <section className="card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by wedding category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | WeddingCategory)}
              className="field h-8 text-[13px]"
            >
              <option value="all">All categories</option>
              {(Object.keys(WEDDING_CATEGORY_LABELS) as WeddingCategory[]).map((k) => (
                <option key={k} value={k}>
                  {WEDDING_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
              className="field h-8 text-[13px]"
            >
              <option value="all">All statuses</option>
              {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((s) => (
                <option key={s} value={s}>
                  {PAYMENT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <span className="num text-[12px] text-[var(--muted)]">
              {rows.length} item{rows.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--faint)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item or vendor..."
              aria-label="Search wedding expenses"
              className="field h-8 w-full pl-8 text-[13px]"
            />
          </div>
        </div>

        <div role="status" className="sr-only">
          {announcement}
        </div>

        <div tabIndex={0} role="region" aria-label="Wedding expenses and vendors table" className="table-scroll">
          <table className="ledger-table min-w-[920px]">
            <thead>
              <tr>
                <SortableHeader label="Item & category" sortKey="name" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                <SortableHeader label="Estimated" sortKey="estimated" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <SortableHeader label="Actual quote" sortKey="quote" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <SortableHeader label="Paid (DP)" sortKey="paid" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <SortableHeader label="Remaining" sortKey="remaining" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
                <SortableHeader label="Due date" sortKey="dueDate" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                <th scope="col">Vendor &amp; contact</th>
                <SortableHeader label="Status" sortKey="status" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
                <th scope="col" className="w-[84px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-[var(--muted)] py-8">
                    No wedding expenses match your filter.
                  </td>
                </tr>
              ) : (
                rows.map((item) => {
                  const rem = getRemainingCost(item);
                  const badgeTone =
                    item.status === 'fully_paid'
                      ? 'positive'
                      : item.status === 'dp_paid'
                        ? 'warning'
                        : 'neutral';
                  return (
                    <tr key={item.id}>
                      <th scope="row" className="min-w-[200px]">
                        <div className="font-medium text-[var(--text)]">{item.name}</div>
                        <div className="text-[12px] text-[var(--muted)]">
                          {WEDDING_CATEGORY_LABELS[item.category]}
                        </div>
                      </th>
                      <td className="num text-[var(--muted)]">{formatIDR(item.estimatedCost)}</td>
                      <td className={`num ${item.actualQuote > 0 ? 'text-[var(--text)] font-medium' : 'text-[var(--faint)]'}`}>
                        {item.actualQuote > 0 ? formatIDR(item.actualQuote) : '—'}
                      </td>
                      <td className="num text-[var(--text)]">{formatIDR(item.amountPaid)}</td>
                      <td className={`num font-semibold ${rem > 0 ? 'text-[var(--text)]' : 'text-[var(--faint)]'}`}>
                        {formatIDR(rem)}
                      </td>
                      <td className="num whitespace-nowrap text-[var(--muted)]">
                        {formatDateShort(item.dueDate)}
                      </td>
                      <td className="max-w-[190px]">
                        <div className="truncate text-[var(--text)]">{item.vendorName}</div>
                        <div className="truncate text-[12px] text-[var(--muted)] num">
                          {item.vendorContact}
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone={badgeTone}>
                          {PAYMENT_STATUS_LABELS[item.status]}
                        </StatusBadge>
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => {
                              setEditing(item);
                              setModalOpen(true);
                            }}
                            className="btn btn-ghost h-8 w-8 p-0"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => dispatch({ type: 'DELETE_EXPENSE', id: item.id })}
                            className="btn btn-ghost h-8 w-8 p-0 hover:text-[var(--negative)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total ({rows.length})</th>
                <td className="num">{formatIDR(sumEst)}</td>
                <td className="num">{sumQuote > 0 ? formatIDR(sumQuote) : '—'}</td>
                <td className="num">{formatIDR(sumPaid)}</td>
                <td className="num text-[var(--data-primary)]">{formatIDR(sumRem)}</td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <ExpenseItemModal
        open={modalOpen}
        editing={editing}
        defaultDueDate={`${state.savings.targetDate}-01`}
        onSave={(item) => dispatch({ type: 'UPSERT_EXPENSE', item })}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
      />
    </div>
  );
}
