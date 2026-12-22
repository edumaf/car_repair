// A price that saves itself: when the keyboard closes, and when the screen is left with it still open.
// Give each one a `key`: it keeps what was typed, so two that swap places on a page would show each other's number.
import { useEffect, useRef, useState } from 'react';

import { parseNumber } from '@/core/parseNumber';
import { currencyAffix } from '@/core/region';
import { TextField } from '@/design/components/TextField';
import { useRegion } from '@/hooks/useRegion';

const textOf = (n: number | null) => (n === null ? '' : String(n));

export function MoneyField({
  label,
  value,
  onSave,
  hint,
  placeholder,
}: {
  label: string;
  value: number | null;
  onSave: (n: number | null) => void;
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
  const commit = () => {
    if (unsaved.current === null) return;
    save.current(parseNumber(unsaved.current));
    unsaved.current = null;
  };
  useEffect(
    () => () => {
      if (unsaved.current !== null) save.current(parseNumber(unsaved.current));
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
      }}
      onBlur={commit}
    />
  );
}
