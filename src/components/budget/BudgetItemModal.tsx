import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type BudgetItem,
} from '../../types';
import { CurrencyInput } from '../common/CurrencyInput';

interface BudgetItemModalProps {
  open: boolean;
  editing: BudgetItem | null;
  onSave: (item: BudgetItem) => void;
  onClose: () => void;
}

export function BudgetItemModal({
  open,
  editing,
  onSave,
  onClose,
}: BudgetItemModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BudgetCategory>('flex');
  const [amount, setAmount] = useState(250_000);
  const [sliderMax, setSliderMax] = useState(2_000_000);

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? '');
      setCategory(editing?.category ?? 'flex');
      setAmount(editing?.amount ?? 250_000);
      setSliderMax(editing?.sliderMax ?? 2_000_000);
    }
  }, [open, editing]);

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
    const trimmed = name.trim();
    if (!trimmed) return;
    const nextMax = Math.max(100_000, sliderMax, amount);
    onSave({
      id: editing?.id ?? `b-${Date.now().toString(36)}`,
      name: trimmed,
      category,
      amount,
      sliderMax: nextMax,
      ...(editing?.isWorkdayFood ? { isWorkdayFood: true } : {}),
    });
    ref.current?.close();
  };

  return (
    <dialog ref={ref} aria-labelledby={titleId}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <h1 id={titleId} className="text-[18px] font-semibold text-[var(--text)] m-0">
          {editing ? 'Edit budget item' : 'Add budget item'}
        </h1>

        <div className="space-y-3">
          <div>
            <label htmlFor="bi-name" className="block text-[13px] font-medium mb-1">
              Line item name
            </label>
            <input
              id="bi-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Internet, Gym, Family Support"
              className="field w-full"
            />
          </div>

          <div>
            <label htmlFor="bi-cat" className="block text-[13px] font-medium mb-1">
              Category
            </label>
            <select
              id="bi-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as BudgetCategory)}
              className="field w-full"
            >
              {(Object.keys(BUDGET_CATEGORY_LABELS) as BudgetCategory[]).map((k) => (
                <option key={k} value={k}>
                  {BUDGET_CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          {!editing?.isWorkdayFood && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="bi-amount" className="block text-[13px] font-medium mb-1">
                  Monthly amount
                </label>
                <CurrencyInput id="bi-amount" value={amount} onChange={setAmount} />
              </div>
              <div>
                <label htmlFor="bi-max" className="block text-[13px] font-medium mb-1">
                  Slider max
                </label>
                <CurrencyInput id="bi-max" value={sliderMax} onChange={setSliderMax} />
              </div>
            </div>
          )}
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
            {editing ? 'Save changes' : 'Add item'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
