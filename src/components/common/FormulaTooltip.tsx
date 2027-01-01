import { useEffect, useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';

let hintFallbackInstalled = false;

function installHintPopoverFallback() {
  if (hintFallbackInstalled || typeof document === 'undefined') return;
  hintFallbackInstalled = true;

  const probe = document.createElement('div');
  probe.setAttribute('popover', 'hint');
  const supportsHint = (probe as HTMLElement & { popover?: string }).popover === 'hint';
  if (!supportsHint) {
    document.addEventListener(
      'beforetoggle',
      (e) => {
        const target = e.target as HTMLElement | null;
        const event = e as ToggleEvent;
        if (!target || !target.id) return;
        const isToggletip =
          target.getAttribute('popover') === 'hint' &&
          document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`);
        if (event.newState === 'open' && isToggletip) {
          target.setAttribute('popover', 'auto');
        }
      },
      true,
    );
  }
}

interface FormulaTooltipProps {
  label: string;
  formula: string;
  description: string;
}

export function FormulaTooltip({ label, formula, description }: FormulaTooltipProps) {
  const reactId = useId();
  const popoverId = `tip-${reactId.replace(/:/g, '')}`;
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    installHintPopoverFallback();
    const pop = popRef.current;
    if (!pop) return;
    const onToggle = (ev: Event) => {
      const te = ev as ToggleEvent;
      setExpanded(te.newState === 'open');
    };
    pop.addEventListener('toggle', onToggle);
    return () => pop.removeEventListener('toggle', onToggle);
  }, []);

  const popoverAttrs = {
    popover: 'hint',
  } as React.HTMLAttributes<HTMLDivElement>;

  const triggerAttrs = {
    popovertarget: popoverId,
    popovertargetaction: 'show',
  } as React.ButtonHTMLAttributes<HTMLButtonElement>;

  return (
    <span className="inline-flex items-center align-middle">
      <button
        ref={btnRef}
        type="button"
        aria-label={`Formula explanation: ${label}`}
        aria-expanded={expanded}
        className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--faint)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--data-primary)] cursor-pointer"
        {...triggerAttrs}
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div
        ref={popRef}
        id={popoverId}
        role="tooltip"
        className="formula-popover"
        {...popoverAttrs}
      >
        <div className="font-semibold text-[var(--text)] mb-1">{label}</div>
        <div className="num text-[12px] font-medium text-[var(--data-primary)] mb-1">
          {formula}
        </div>
        <p className="text-[var(--muted)] m-0">{description}</p>
      </div>
    </span>
  );
}
