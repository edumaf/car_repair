// A price that saves itself: when the keyboard closes, and when the screen is left with it still open.
// Give each one a `key`: it keeps what was typed, so two that swap places on a page would show each other's number.
import { useEffect, useRef, useState } from 'react';

import { parseNumber } from '@/core/parseNumber';
import { currencyAffix } from '@/core/region';
import { TextField } from '@/design/components/TextField';
import { useOnBackground } from '@/hooks/useOnBackground';
import { useRegion } from '@/hooks/useRegion';

const textOf = (n: number | null) => (n === null ? '' : String(n));

export function MoneyField({
  label,
  value,
  onSave,
  onType,
  hint,
  placeholder,
}: {
  label: string;
  value: number | null;
  onSave: (n: number | null) => void;
  /** Every change, before it's saved: for a form that opens while the keyboard is still up. */
  onType?: (n: number | null) => void;
  hint?: string;
  placeholder?: string;
}) {
  const region = useRegion();
  const [text, setText] = useState(textOf(value));
  const unsaved = useRef<string | null>(null);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });
  /** Only an empty field clears the price: "12.5.6" is a slip, and the price that was there stays. */
  const store = () => {
    const typed = unsaved.current;
    unsaved.current = null;
    if (typed === null) return true;
    const n = parseNumber(typed);
    if (n === null && typed.trim()) return false;
    save.current(n);
    return true;
  };
  useOnBackground(store);
  useEffect(
    () => () => {
      store();
    },
    [],
  );
  return (
    <TextField
      label={label}
      hint={hint}
      placeholder={placeholder}
      {...currencyAffix(region)}
      keyboardType="number-pad"
      value={text}
      onChangeText={(v) => {
        setText(v);
        unsaved.current = v;
        onType?.(parseNumber(v));
      }}
      onBlur={() => {
        if (!store()) setText(textOf(value));
      }}
    />
  );
}
