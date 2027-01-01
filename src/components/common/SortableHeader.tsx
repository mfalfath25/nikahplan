import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

interface SortableHeaderProps<K extends string> {
  label: string;
  sortKey: K;
  activeKey: K;
  direction: SortDirection;
  onSort: (key: K) => void;
  align?: 'left' | 'right';
}

export function SortableHeader<K extends string>({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  align = 'left',
}: SortableHeaderProps<K>) {
  const isActive = activeKey === sortKey;
  const ariaSort = isActive
    ? direction === 'asc'
      ? 'ascending'
      : 'descending'
    : undefined;

  return (
    <th scope="col" aria-sort={ariaSort} className={align === 'right' ? 'num' : undefined}>
      <button
        type="button"
        aria-description="Sortable"
        onClick={() => onSort(sortKey)}
        className={`sort-btn ${align === 'right' ? 'num' : ''} ${
          isActive ? 'text-[var(--text)]' : ''
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 shrink-0 opacity-50" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}
