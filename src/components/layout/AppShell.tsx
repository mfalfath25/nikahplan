import type { ReactNode } from 'react';
import {
  AlertTriangle,
  LayoutDashboard,
  ListChecks,
  PiggyBank,
  Settings,
  Wallet,
} from 'lucide-react';
import type { TabId } from '../../types';
import { useNikahPlan } from '../../store/NikahPlanContext';
import { formatIDR } from '../../utils/currency';
import { BrandMark } from '../common/BrandMark';
import { HeaderThemeToggle } from '../common/ThemeToggle';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', Icon: LayoutDashboard },
  { id: 'budget', label: 'Monthly Budget', shortLabel: 'Budget', Icon: Wallet },
  { id: 'savings', label: 'Savings & Runway', shortLabel: 'Savings', Icon: PiggyBank },
  { id: 'expenses', label: 'Wedding Expenses', shortLabel: 'Expenses', Icon: ListChecks },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', Icon: Settings },
];

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const { derived } = useNikahPlan();
  const { isOverAllocated, overAllocationAmount } = derived.budget;

  return (
    <div className="min-h-dvh bg-[var(--ground)] text-[var(--text)] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--ground)]">
        <div className="mx-auto flex h-[52px] sm:h-[56px] max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--data-primary)] rounded"
          >
            <BrandMark />
            <span>NikahPlan</span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden sm:flex items-center gap-1 h-full">
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(id)}
                  className={`relative flex h-full items-center px-3 text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--data-primary)] ${
                    active
                      ? 'text-[var(--text)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <span>{label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 border-b-2 border-[var(--text)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isOverAllocated && (
              <button
                type="button"
                onClick={() => onSelectTab('budget')}
                className="hidden md:inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--pill-neg-bg)] px-2 py-1 text-[12px] font-medium text-[var(--pill-neg-ink)] cursor-pointer"
                title="Monthly allocations exceed regular monthly income"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="num">-{formatIDR(overAllocationAmount)}/mo</span>
              </button>
            )}
            <HeaderThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6 pt-6 pb-24 sm:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile primary"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)] sm:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--data-primary)] ${
                active ? 'text-[var(--text)]' : 'text-[var(--muted)]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 top-0 border-t-2 border-[var(--text)]"
                />
              )}
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
