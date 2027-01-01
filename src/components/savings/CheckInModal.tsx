import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { CheckInEntry } from '../../types';
import { addMonths } from '../../utils/currency';
import { CurrencyInput } from '../common/CurrencyInput';

interface CheckInModalProps {
  open: boolean;
  editing: CheckInEntry | null;
  defaultMonth: string;
  defaultDeposit: number;
  onSave: (entry: CheckInEntry) => void;
  onClose: () => void;
}

export function CheckInModal({
  open,
  editing,
  defaultMonth,
  defaultDeposit,
  onSave,
  onClose,
}: CheckInModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [month, setMonth] = useState(defaultMonth);
  const [actualDeposit, setActualDeposit] = useState(defaultDeposit);
  const [thrContribution, setThrContribution] = useState(0);
  const [sinkingWithdrawal, setSinkingWithdrawal] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setMonth(editing?.month ?? addMonths(defaultMonth, 1));
      setActualDeposit(editing?.actualDeposit ?? Math.max(0, defaultDeposit));
      setThrContribution(editing?.thrContribution ?? 0);
      setSinkingWithdrawal(editing?.sinkingWithdrawal ?? 0);
      setNote(editing?.note ?? '');
    }
  }, [open, editing, defaultMonth, defaultDeposit]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onDialogClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onDialogClose);
    return () => dialog.removeEventListener('close', onDialogClose);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}$/.test(month)) return;
    onSave({
      id: editing?.id ?? `ci-${month}-${Date.now().toString(36)}`,
      month,
      actualDeposit,
      thrContribution,
      sinkingWithdrawal,
      note: note.trim(),
    });
    ref.current?.close();
  };

  return (
    <dialog ref={ref} aria-labelledby={titleId}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <h1 id={titleId} className="text-[18px] font-semibold text-[var(--text)] m-0">
          {editing ? 'Edit monthly check-in' : 'Log monthly check-in'}
        </h1>

        <div className="space-y-3">
          <div>
            <label htmlFor="ci-month" className="block text-[13px] font-medium mb-1">
              Month
            </label>
            <input
              id="ci-month"
              type="month"
              required
              autoFocus
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="field num w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ci-dep" className="block text-[13px] font-medium mb-1">
                Actual Marriage deposit
              </label>
              <CurrencyInput id="ci-dep" value={actualDeposit} onChange={setActualDeposit} />
            </div>
            <div>
              <label htmlFor="ci-thr" className="block text-[13px] font-medium mb-1">
                THR contribution
              </label>
              <CurrencyInput id="ci-thr" value={thrContribution} onChange={setThrContribution} />
            </div>
          </div>

          <div>
            <label htmlFor="ci-sink" className="block text-[13px] font-medium mb-1">
              Irregular withdrawal (from sinking fund)
            </label>
            <CurrencyInput
              id="ci-sink"
              value={sinkingWithdrawal}
              onChange={setSinkingWithdrawal}
            />
            <p className="mt-1 text-[11px] text-[var(--muted)] m-0">
              Tracked separately from your Marriage Fund so irregular spikes stay visible.
            </p>
          </div>

          <div>
            <label htmlFor="ci-note" className="block text-[13px] font-medium mb-1">
              Note
            </label>
            <input
              id="ci-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Payday transfer to RDPU; AC service from sinking fund"
              className="field w-full"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Save check-in' : 'Save log'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
