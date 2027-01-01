import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { THEME_STORAGE_KEY } from '../../store/persistence';
import type { ThemePreference } from '../../types';

function getSystemScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredPreference(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return 'system';
}

function applyThemePreference(pref: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (pref === 'system') {
    if (meta) meta.setAttribute('content', 'light dark');
    delete document.documentElement.dataset.theme;
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } catch {
      // ignore
    }
  } else {
    if (meta) meta.setAttribute('content', pref);
    document.documentElement.dataset.theme = pref;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // ignore
    }
  }
}

export function useThemePreference() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [systemScheme, setSystemScheme] = useState<'light' | 'dark'>(getSystemScheme);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemScheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        const next: ThemePreference =
          e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setPreferenceState(next);
        applyThemePreference(next);
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const resolved: 'light' | 'dark' = preference === 'system' ? systemScheme : preference;

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    applyThemePreference(next);
  };

  // Two-state toggle per Modern Web Guidance: flip rendered scheme; remove key if matching OS
  const toggleRendered = () => {
    const target: 'light' | 'dark' = resolved === 'dark' ? 'light' : 'dark';
    if (target === systemScheme) {
      setPreference('system');
    } else {
      setPreference(target);
    }
  };

  return { preference, resolved, systemScheme, setPreference, toggleRendered };
}

export function HeaderThemeToggle() {
  const { resolved, toggleRendered } = useThemePreference();
  const nextLabel = resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleRendered}
      aria-label={nextLabel}
      title={nextLabel}
      className="btn btn-ghost h-9 w-9 p-0 text-[var(--text)]"
    >
      {resolved === 'dark' ? (
        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
    </button>
  );
}

export function SettingsThemePicker() {
  const { preference, systemScheme, setPreference } = useThemePreference();
  const options: { id: ThemePreference; label: string; Icon: typeof Monitor }[] = [
    {
      id: 'system',
      label: `System (${systemScheme === 'dark' ? 'Dark' : 'Light'})`,
      Icon: Monitor,
    },
    { id: 'light', label: 'Light', Icon: Sun },
    { id: 'dark', label: 'Dark', Icon: Moon },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Color theme preference"
      className="inline-flex flex-wrap gap-1 rounded-[6px] bg-[var(--raised)] p-1 border border-[var(--border)]"
    >
      {options.map(({ id, label, Icon }) => {
        const selected = preference === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setPreference(id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-[13px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--data-primary)] ${
              selected
                ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--control)]'
                : 'text-[var(--muted)] border border-transparent hover:text-[var(--text)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
