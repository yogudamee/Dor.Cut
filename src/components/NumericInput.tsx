import React, { useEffect, useState } from 'react';
import {
  clamp,
  resolveNumericDraftCommit,
  sanitizeNumericDraft,
  tryParseInRangeDraft,
} from '../utils/imageMath';

interface NumericInputProps {
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  onChange: (committedOrLiveValue: number) => void;
}

/**
 * Shortcut-safe integer text input that:
 * 1. Uses type="text" + inputMode="numeric" and stops key event propagation so
 *    typing digits never triggers browser/extension/host keyboard shortcuts.
 * 2. Keeps an un-clamped local string draft while focused so users can freely
 *    clear all digits ("") and type multi-digit values (e.g. "1" -> "12" -> "1200")
 *    without premature minimum clamping.
 * 3. Updates live when the typed integer is within [min, max], and clamps cleanly
 *    on Enter or blur.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  min,
  max,
  disabled = false,
  placeholder = '—',
  className = '',
  ariaLabel,
  onChange,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState<string>(disabled ? '' : String(value));

  useEffect(() => {
    if (!isFocused) {
      setDraft(disabled ? '' : String(value));
    }
  }, [value, disabled, isFocused]);

  const commitDraft = (rawDraft: string) => {
    if (disabled) return;
    const committed = resolveNumericDraftCommit(rawDraft, min, max, value);
    setDraft(String(committed));
    if (committed !== value) {
      onChange(committed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Isolate all keystrokes inside numeric editor from external/host shortcut listeners
    e.stopPropagation();

    if (e.key === 'Enter') {
      e.preventDefault();
      commitDraft(draft);
      e.currentTarget.blur();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setDraft(String(value));
      e.currentTarget.blur();
      return;
    }

    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const base = tryParseInRangeDraft(draft, min, max) ?? value;
      const next = clamp(base + (e.key === 'ArrowUp' ? step : -step), min, max);
      setDraft(String(next));
      onChange(next);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      spellCheck={false}
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
      value={isFocused ? draft : disabled ? '' : String(value)}
      onFocus={(e) => {
        setIsFocused(true);
        setDraft(String(value));
        e.currentTarget.select();
      }}
      onBlur={() => {
        setIsFocused(false);
        commitDraft(draft);
      }}
      onChange={(e) => {
        const cleaned = sanitizeNumericDraft(e.target.value);
        setDraft(cleaned);
        const liveVal = tryParseInRangeDraft(cleaned, min, max);
        if (liveVal !== null && liveVal !== value) {
          onChange(liveVal);
        }
      }}
      onKeyDown={handleKeyDown}
      onKeyUp={(e) => e.stopPropagation()}
      onKeyPress={(e) => e.stopPropagation()}
      className={className}
    />
  );
};
