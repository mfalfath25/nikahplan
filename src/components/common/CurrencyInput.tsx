import { useEffect, useState } from 'react';
import { formatDigitsOnly, parseIDRInput } from '../../utils/currency';

interface CurrencyInputProps {
  id?: string;
  value: number;
  onChange: (next: number) => void;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
  max?: number;
  placeholder?: string;
}

export function CurrencyInput({
  id,
  value,
  onChange,
  ariaLabel,
  className = '',
  disabled = false,
  max = 1e12,
  placeholder = '0',
}: CurrencyInputProps) {
  const [text, setText] = useState(() => formatDigitsOnly(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatDigitsOnly(value));
    }
  }, [value, focused]);

  return (
    <div className={`relative flex items-center ${className}`}>
      <span
        className="pointer-events-none absolute left-2.5 text-[12px] font-medium text-[var(--faint)] select-none"
        aria-hidden="true"
      >
        Rp
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        disabled={disabled}
        placeholder={placeholder}
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          const parsed = Math.min(max, parseIDRInput(text));
          setText(formatDigitsOnly(parsed));
          if (parsed !== value) onChange(parsed);
        }}
        onChange={(e) => {
          const parsed = Math.min(max, parseIDRInput(e.target.value));
          setText(e.target.value === '' ? '' : formatDigitsOnly(parsed));
          onChange(parsed);
        }}
        className="field num w-full pl-8 pr-2.5 text-right disabled:opacity-60 disabled:cursor-not-allowed"
      />
    </div>
  );
}
