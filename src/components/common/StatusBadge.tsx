import type { ReactNode } from 'react';

type BadgeTone = 'positive' | 'negative' | 'warning' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  positive: 'bg-[var(--pill-pos-bg)] text-[var(--pill-pos-ink)]',
  negative: 'bg-[var(--pill-neg-bg)] text-[var(--pill-neg-ink)]',
  warning: 'bg-[var(--pill-warn-bg)] text-[var(--pill-warn-ink)]',
  neutral: 'bg-[var(--pill-neu-bg)] text-[var(--pill-neu-ink)]',
};

export function StatusBadge({
  tone,
  children,
}: {
  tone: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-[22px] items-center rounded-[4px] px-2 text-[11px] font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
