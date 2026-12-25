import { useId } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { minTouch, radius, space, useTheme } from '../tokens';
import { type } from '../typography';
import { AppText } from './AppText';
import { KeyboardDone, needsDoneBar } from './KeyboardDone';
import { tr } from '@/core/i18n/i18n';
import { latinDigits } from '@/core/parseNumber';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  /** Shown before the input, e.g. "$". */
  prefix?: string;
  suffix?: string;
  hint?: string;
  /** Multi-line boxes: how many lines are there before it grows. */
  lines?: number;
}

/** Number fields keep digits and separators ("£1,000" pasted next to our own £), and not more than a price needs. */
const MAX_NUMBER = 12;
const onlyNumber = (text: string) =>
  latinDigits(text)
    .replace(/[^\d.,\s]/g, '')
    .replace(/^\D+/, '')
    .slice(0, MAX_NUMBER);

export function TextField({ label, prefix, suffix, hint, multiline, lines = 4, onChangeText, ...rest }: TextFieldProps) {
  const t = useTheme();
  // Every keyboard can be closed: Enter closes it (also in multi-line boxes), number pads get a Done bar.
  const doneId = useId();
  const doneBar = needsDoneBar(rest.keyboardType);
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{label}</AppText>
      <View style={[styles.box, { backgroundColor: t.surface, borderColor: t.fieldBorder }, multiline && styles.multi]}>
        {prefix ? <AppText tone="muted">{prefix}</AppText> : null}
        <TextInput
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          inputAccessoryViewID={doneBar ? doneId : undefined}
          {...rest}
          onChangeText={
            rest.keyboardType && /^(number|decimal)-pad$/.test(rest.keyboardType)
              ? (text) => onChangeText?.(onlyNumber(text))
              : onChangeText
          }
          placeholder={rest.placeholder ? tr(rest.placeholder) : undefined}
          multiline={multiline}
          accessibilityLabel={tr(label)}
          placeholderTextColor={t.faint}
          style={[type.body, styles.input, { color: t.ink }, multiline && [styles.multiInput, { minHeight: lines * 22 }]]}
        />
        {suffix ? <AppText tone="muted">{suffix}</AppText> : null}
      </View>
      {doneBar ? <KeyboardDone id={doneId} /> : null}
      {hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    minHeight: minTouch + 4,
  },
  input: { flex: 1, minWidth: 0, minHeight: minTouch, paddingVertical: space.sm },
  multi: { alignItems: 'flex-start', paddingVertical: space.xs },
  multiInput: { textAlignVertical: 'top' },
});
