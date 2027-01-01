import { useId, useRef, useState, type ChangeEvent } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { getStorageByteSize, parseImportedBackup } from '../../store/persistence';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { SettingsThemePicker } from '../common/ThemeToggle';

export function SettingsTab() {
  const { state, dispatch } = useNikahPlan();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const startId = useId();
  const targetId = useId();
  const lpsId = useId();

  const byteSize = getStorageByteSize();
  const kbSize = (byteSize / 1024).toFixed(1);

  const handleExportBackup = () => {
    const today = new Date().toISOString().slice(0, 10);
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nikahplan-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: `Exported nikahplan-backup-${today}.json.` });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseImportedBackup(text);
      if (!result.ok) {
        setFeedback({ type: 'err', text: result.error });
        return;
      }
      dispatch({ type: 'IMPORT_STATE', state: result.state });
      setFeedback({ type: 'ok', text: `Restored backup from ${file.name}.` });
    } catch {
      setFeedback({ type: 'err', text: 'Could not read the selected file.' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="pb-2">
        <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)] m-0">
          Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--muted)] m-0">
          Theme preference, planning timeline defaults, JSON backup, and demo reset.
        </p>
      </div>

      {/* Section 1: Appearance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 py-5 border-t border-[var(--border)]">
        <div className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[var(--text)] m-0">Appearance</h2>
          <p className="mt-1 text-[13px] text-[var(--muted)] m-0">
            Follow your operating system theme automatically or pin light/dark mode for this browser.
          </p>
        </div>
        <div className="lg:col-span-7 card p-5 space-y-4">
          <div>
            <div className="text-[13px] font-medium text-[var(--text)] mb-2">Color scheme</div>
            <SettingsThemePicker />
          </div>
          <div className="well p-3 flex items-center justify-between gap-3 text-[12px]">
            <span className="text-[var(--muted)]">Active palette preview</span>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 rounded border border-[var(--border)] bg-[var(--ground)]" title="Ground" />
              <span className="inline-flex h-5 w-5 rounded border border-[var(--border)] bg-[var(--surface)]" title="Surface" />
              <span className="inline-flex h-5 w-5 rounded bg-[var(--primary-bg)]" title="Primary ink" />
              <span className="inline-flex h-5 w-5 rounded bg-[var(--data-primary)]" title="Data accent" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Plan Horizon & LPS Rate */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 py-5 border-t border-[var(--border)]">
        <div className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[var(--text)] m-0">
            Plan Horizon &amp; LPS Benchmark
          </h2>
          <p className="mt-1 text-[13px] text-[var(--muted)] m-0">
            Adjust start month, wedding target date, and indicative LPS commercial bank guarantee rate (TBP).
          </p>
        </div>
        <div className="lg:col-span-7 card p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor={startId} className="block text-[13px] font-medium mb-1">
              Start month
            </label>
            <input
              id={startId}
              type="month"
              value={state.savings.startMonth}
              onChange={(e) => {
                if (e.target.value) {
                  dispatch({ type: 'UPDATE_SAVINGS', patch: { startMonth: e.target.value } });
                }
              }}
              className="field num w-full"
            />
          </div>
          <div>
            <label htmlFor={targetId} className="block text-[13px] font-medium mb-1">
              Wedding target
            </label>
            <input
              id={targetId}
              type="month"
              value={state.savings.targetDate}
              onChange={(e) => {
                if (e.target.value) {
                  dispatch({ type: 'UPDATE_SAVINGS', patch: { targetDate: e.target.value } });
                }
              }}
              className="field num w-full"
            />
          </div>
          <div>
            <label htmlFor={lpsId} className="block text-[13px] font-medium mb-1">
              LPS TBP rate (%)
            </label>
            <input
              id={lpsId}
              type="number"
              min={0}
              max={20}
              step={0.25}
              value={state.savings.yieldConfig.lpsRateCapPct}
              onChange={(e) =>
                dispatch({
                  type: 'UPDATE_YIELD',
                  patch: { lpsRateCapPct: Math.max(0, Math.min(20, Number(e.target.value) || 0)) },
                })
              }
              className="field num w-full text-right"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Backup & Restore */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 py-5 border-t border-[var(--border)]">
        <div className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[var(--text)] m-0">
            Local Backup &amp; Portability
          </h2>
          <p className="mt-1 text-[13px] text-[var(--muted)] m-0">
            All data stays in your browser&apos;s localStorage. Export JSON backups regularly before clearing site data.
          </p>
        </div>
        <div className="lg:col-span-7 card p-5 space-y-4">
          <dl className="m-0 well p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px]">
            <div>
              <dt className="text-[var(--muted)]">Budget items</dt>
              <dd className="m-0 mt-0.5 num text-[16px] font-semibold text-[var(--text)]">
                {state.budgetItems.length}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--muted)]">Check-ins</dt>
              <dd className="m-0 mt-0.5 num text-[16px] font-semibold text-[var(--text)]">
                {state.savings.checkIns.length}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--muted)]">Wedding items</dt>
              <dd className="m-0 mt-0.5 num text-[16px] font-semibold text-[var(--text)]">
                {state.expenses.length}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--muted)]">Storage used</dt>
              <dd className="m-0 mt-0.5 num text-[16px] font-semibold text-[var(--text)]">
                {kbSize} KB
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExportBackup} className="btn btn-primary">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Import NikahPlan JSON backup file"
            />
          </div>

          {feedback && (
            <p
              role="status"
              className={`m-0 rounded-[6px] px-3 py-2 text-[13px] ${
                feedback.type === 'ok'
                  ? 'bg-[var(--pill-pos-bg)] text-[var(--pill-pos-ink)]'
                  : 'bg-[var(--pill-neg-bg)] text-[var(--pill-neg-ink)]'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </section>

      {/* Section 4: Reset */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 py-5 border-t border-[var(--border)]">
        <div className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[var(--text)] m-0">
            Reset to Demo Data
          </h2>
          <p className="mt-1 text-[13px] text-[var(--muted)] m-0">
            Replaces your current income, budget allocations, check-ins, and wedding expenses with the seeded Indonesian defaults.
          </p>
        </div>
        <div className="lg:col-span-7 card p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[var(--muted)] m-0">
            Export a JSON backup first if you want to keep your changes.
          </p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn btn-danger"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset to Demo Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset NikahPlan to demo data?"
        description="This permanently replaces your current budget, check-in ledger, and wedding vendor list in this browser with the default Rp 10.500.000 demo plan."
        confirmLabel="Reset data"
        destructive
        onConfirm={() => {
          dispatch({ type: 'RESET_DEMO' });
          setFeedback({ type: 'ok', text: 'Reset complete. Demo defaults restored.' });
        }}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
