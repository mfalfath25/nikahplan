import { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      const val = dialog.returnValue;
      dialog.returnValue = '';
      if (val === 'confirm') onConfirm();
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback light dismiss for browsers without closedby="any"
    let cleanupOutside: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupOutside = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupOutside?.();
    };
  }, [onConfirm, onClose]);

  const dialogAttrs = { closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>;

  return (
    <dialog ref={ref} aria-labelledby={titleId} {...dialogAttrs}>
      <form method="dialog" className="p-5">
        <h1 id={titleId} className="text-[18px] font-semibold text-[var(--text)] m-0">
          {title}
        </h1>
        <p className="mt-2 mb-5 text-[14px] text-[var(--muted)] leading-relaxed">
          {description}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="submit"
            value="cancel"
            autoFocus={destructive}
            className="btn btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            value="confirm"
            autoFocus={!destructive}
            className={destructive ? 'btn btn-danger font-semibold' : 'btn btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
