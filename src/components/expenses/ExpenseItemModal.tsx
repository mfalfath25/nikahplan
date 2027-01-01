import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  PAYMENT_STATUS_LABELS,
  WEDDING_CATEGORY_LABELS,
  type PaymentStatus,
  type WeddingCategory,
  type WeddingExpenseItem,
} from '../../types';
import { CurrencyInput } from '../common/CurrencyInput';

interface ExpenseItemModalProps {
  open: boolean;
  editing: WeddingExpenseItem | null;
  defaultDueDate: string;
  onSave: (item: WeddingExpenseItem) => void;
  onClose: () => void;
}

export function ExpenseItemModal({
  open,
  editing,
  defaultDueDate,
  onSave,
  onClose,
}: ExpenseItemModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<WeddingCategory>('venue');
  const [estimatedCost, setEstimatedCost] = useState(0);
  const [actualQuote, setActualQuote] = useState(0);
  const [amountPaid, setAmountPaid] = useState(0);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [status, setStatus] = useState<PaymentStatus>('planned');

  useEffect(() => {
    if (open) {
      setName(editing?.name ?? '');
      setCategory(editing?.category ?? 'venue');
      setEstimatedCost(editing?.estimatedCost ?? 0);
      setActualQuote(editing?.actualQuote ?? 0);
      setAmountPaid(editing?.amountPaid ?? 0);
      setDueDate(editing?.dueDate ?? defaultDueDate);
      setVendorName(editing?.vendorName ?? '');
      setVendorContact(editing?.vendorContact ?? '');
      setStatus(editing?.status ?? 'planned');
    }
  }, [open, editing, defaultDueDate]);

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

  const effective = actualQuote > 0 ? actualQuote : estimatedCost;
  const looksPaid = effective > 0 && amountPaid >= effective && status !== 'fully_paid';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      id: editing?.id ?? `ex-${Date.now().toString(36)}`,
      category,
      name: trimmed,
      estimatedCost,
      actualQuote,
      amountPaid,
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : defaultDueDate,
      vendorName: vendorName.trim() || '—',
      vendorContact: vendorContact.trim() || '—',
      status,
    });
    ref.current?.close();
  };

  return (
    <dialog ref={ref} aria-labelledby={titleId}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <h1 id={titleId} className="text-[18px] font-semibold text-[var(--text)] m-0">
          {editing ? 'Edit wedding expense' : 'Add wedding expense'}
        </h1>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="ex-name" className="block text-[13px] font-medium mb-1">
                Item name
              </label>
              <input
                id="ex-name"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Intimate Catering 150 pax"
                className="field w-full"
              />
            </div>

            <div>
              <label htmlFor="ex-cat" className="block text-[13px] font-medium mb-1">
                Category
              </label>
              <select
                id="ex-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as WeddingCategory)}
                className="field w-full"
              >
                {(Object.keys(WEDDING_CATEGORY_LABELS) as WeddingCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {WEDDING_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ex-status" className="block text-[13px] font-medium mb-1">
                Payment status
              </label>
              <select
                id="ex-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                className="field w-full"
              >
                {(Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {PAYMENT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ex-est" className="block text-[13px] font-medium mb-1">
                Estimated cost
              </label>
              <CurrencyInput id="ex-est" value={estimatedCost} onChange={setEstimatedCost} />
            </div>
            <div>
              <label htmlFor="ex-quote" className="block text-[13px] font-medium mb-1">
                Actual quote
              </label>
              <CurrencyInput id="ex-quote" value={actualQuote} onChange={setActualQuote} />
            </div>
            <div>
              <label htmlFor="ex-paid" className="block text-[13px] font-medium mb-1">
                Paid (DP / inst.)
              </label>
              <CurrencyInput id="ex-paid" value={amountPaid} onChange={setAmountPaid} />
            </div>
          </div>

          {looksPaid && (
            <p className="m-0 rounded-[6px] bg-[var(--pill-pos-bg)] px-3 py-2 text-[12px] text-[var(--pill-pos-ink)]">
              Amount paid covers the full effective cost. Consider marking status as Fully Paid.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ex-due" className="block text-[13px] font-medium mb-1">
                Due date
              </label>
              <input
                id="ex-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="field num w-full"
              />
            </div>
            <div>
              <label htmlFor="ex-vendor" className="block text-[13px] font-medium mb-1">
                Vendor name
              </label>
              <input
                id="ex-vendor"
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="Vendor or self-managed"
                className="field w-full"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ex-contact" className="block text-[13px] font-medium mb-1">
              Vendor contact (WhatsApp / phone / IG)
            </label>
            <input
              id="ex-contact"
              type="text"
              value={vendorContact}
              onChange={(e) => setVendorContact(e.target.value)}
              placeholder="0812-xxxx-xxxx"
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
            {editing ? 'Save changes' : 'Add expense'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
