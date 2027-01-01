import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { CheckInEntry } from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { exportToCsv, formatIDR, formatMonthLabel } from '../../utils/currency';
import { SortableHeader, type SortDirection } from '../common/SortableHeader';

type LedgerSortKey = 'month' | 'deposit' | 'thr' | 'sinking' | 'balance';

interface CheckInLedgerProps {
  onAdd: () => void;
  onEdit: (entry: CheckInEntry) => void;
}

export function CheckInLedger({ onAdd, onEdit }: CheckInLedgerProps) {
  const { state, dispatch, derived } = useNikahPlan();
  const { runway } = derived;
  const { sinkingFundSummary, ledgerRunningBalances } = runway;

  const [filterMode, setFilterMode] = useState<'all' | 'thr' | 'sinking'>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<LedgerSortKey>('month');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [announcement, setAnnouncement] = useState('');

  const handleSort = (key: LedgerSortKey) => {
    const nextDir: SortDirection =
      sortKey === key ? (sortDir === 'asc' ? 'desc' : 'asc') : 'desc';
    setSortKey(key);
    setSortDir(nextDir);
    setAnnouncement(`Sorted ledger by ${key}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`);
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.savings.checkIns.filter((entry) => {
      if (filterMode === 'thr' && entry.thrContribution <= 0) return false;
      if (filterMode === 'sinking' && entry.sinkingWithdrawal <= 0) return false;
      if (
        q &&
        !entry.month.includes(q) &&
        !formatMonthLabel(entry.month, 'long').toLowerCase().includes(q) &&
        !entry.note.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const factor = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'deposit') return factor * (a.actualDeposit - b.actualDeposit);
      if (sortKey === 'thr') return factor * (a.thrContribution - b.thrContribution);
      if (sortKey === 'sinking') return factor * (a.sinkingWithdrawal - b.sinkingWithdrawal);
      if (sortKey === 'balance') {
        return factor * ((ledgerRunningBalances[a.id] ?? 0) - (ledgerRunningBalances[b.id] ?? 0));
      }
      return factor * a.month.localeCompare(b.month);
    });
  }, [state.savings.checkIns, filterMode, search, sortKey, sortDir, ledgerRunningBalances]);

  const totalDep = rows.reduce((s, r) => s + r.actualDeposit, 0);
  const totalThr = rows.reduce((s, r) => s + r.thrContribution, 0);
  const totalSink = rows.reduce((s, r) => s + r.sinkingWithdrawal, 0);

  const handleExportCsv = () => {
    exportToCsv(
      'nikahplan-check-in-ledger.csv',
      ['Month', 'Actual Deposit (IDR)', 'THR Contribution (IDR)', 'Sinking Withdrawal (IDR)', 'Running Marriage Balance (IDR)', 'Note'],
      rows.map((r) => [
        r.month,
        r.actualDeposit,
        r.thrContribution,
        r.sinkingWithdrawal,
        ledgerRunningBalances[r.id] ?? 0,
        r.note,
      ]),
    );
  };

  return (
    <section className="card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-[var(--border)] space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text)] m-0">
              Monthly Check-in Ledger
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--muted)] m-0">
              Log actual deposits, THR transfers, and irregular expenses pulled from your sinking fund.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExportCsv} className="btn btn-secondary btn-sm">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <button type="button" onClick={onAdd} className="btn btn-primary btn-sm">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log check-in
            </button>
          </div>
        </div>

        {/* Sinking fund reconciliation strip */}
        <div className="well px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
          <div className="flex sm:block items-center justify-between">
            <span className="text-[var(--muted)]">Sinking budgeted (logged mo)</span>
            <div className="num font-semibold text-[var(--text)]">
              {formatIDR(sinkingFundSummary.budgetedToDate)}
            </div>
          </div>
          <div className="flex sm:block items-center justify-between">
            <span className="text-[var(--muted)]">Irregular expenses withdrawn</span>
            <div className="num font-semibold text-[var(--text)]">
              {formatIDR(sinkingFundSummary.totalWithdrawn)}
            </div>
          </div>
          <div className="flex sm:block items-center justify-between">
            <span className="text-[var(--muted)]">Sinking buffer remaining</span>
            <div
              className={`num font-semibold ${
                sinkingFundSummary.netSinkingBalance < 0
                  ? 'text-[var(--negative)]'
                  : 'text-[var(--positive)]'
              }`}
            >
              {formatIDR(sinkingFundSummary.netSinkingBalance, { signed: true })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter check-in entries">
            {(
              [
                ['all', 'All entries'],
                ['thr', 'With THR'],
                ['sinking', 'With withdrawal'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterMode(id)}
                className={`h-8 rounded-[6px] px-2.5 text-[12px] font-medium cursor-pointer border ${
                  filterMode === id
                    ? 'bg-[var(--active)] text-[var(--text)] border-[var(--control)]'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:bg-[var(--raised)]'
                }`}
              >
                {label}
              </button>
            ))}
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
              placeholder="Search month or note..."
              aria-label="Search check-in ledger"
              className="field h-8 w-full pl-8 text-[13px]"
            />
          </div>
        </div>
      </div>

      <div role="status" className="sr-only">
        {announcement}
      </div>

      <div tabIndex={0} role="region" aria-label="Monthly check-in ledger table" className="table-scroll">
        <table className="ledger-table min-w-[680px]">
          <thead>
            <tr>
              <SortableHeader label="Month" sortKey="month" activeKey={sortKey} direction={sortDir} onSort={handleSort} />
              <SortableHeader label="Actual deposit" sortKey="deposit" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
              <SortableHeader label="THR added" sortKey="thr" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
              <SortableHeader label="Sinking drawn" sortKey="sinking" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
              <SortableHeader label="Running balance" sortKey="balance" activeKey={sortKey} direction={sortDir} onSort={handleSort} align="right" />
              <th scope="col">Note</th>
              <th scope="col" className="w-[84px] text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-[var(--muted)] py-8">
                  No check-in entries match your filter.
                </td>
              </tr>
            ) : (
              rows.map((entry) => (
                <tr key={entry.id}>
                  <th scope="row" className="font-medium text-[var(--text)] whitespace-nowrap num">
                    {formatMonthLabel(entry.month, 'short')}
                  </th>
                  <td className="num text-[var(--text)]">{formatIDR(entry.actualDeposit)}</td>
                  <td
                    className={`num ${
                      entry.thrContribution > 0 ? 'text-[var(--data-primary)] font-medium' : 'text-[var(--faint)]'
                    }`}
                  >
                    {entry.thrContribution > 0 ? formatIDR(entry.thrContribution) : '—'}
                  </td>
                  <td
                    className={`num ${
                      entry.sinkingWithdrawal > 0 ? 'text-[var(--text)]' : 'text-[var(--faint)]'
                    }`}
                  >
                    {entry.sinkingWithdrawal > 0 ? formatIDR(entry.sinkingWithdrawal) : '—'}
                  </td>
                  <td className="num font-semibold text-[var(--text)]">
                    {formatIDR(ledgerRunningBalances[entry.id] ?? 0)}
                  </td>
                  <td className="text-[var(--muted)] max-w-[260px] truncate" title={entry.note}>
                    {entry.note || '—'}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${formatMonthLabel(entry.month, 'long')} check-in`}
                        onClick={() => onEdit(entry)}
                        className="btn btn-ghost h-8 w-8 p-0"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${formatMonthLabel(entry.month, 'long')} check-in`}
                        onClick={() => dispatch({ type: 'DELETE_CHECK_IN', id: entry.id })}
                        className="btn btn-ghost h-8 w-8 p-0 hover:text-[var(--negative)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total ({rows.length})</th>
              <td className="num">{formatIDR(totalDep)}</td>
              <td className="num">{formatIDR(totalThr)}</td>
              <td className="num">{formatIDR(totalSink)}</td>
              <td className="num text-[var(--data-primary)]">
                {formatIDR(runway.currentActualBalance)}
              </td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
