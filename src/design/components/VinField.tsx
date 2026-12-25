// Signature component: VIN input in mono with live validation (CLAUDE.md §6.2, §12). The 17 characters keep one fixed
// width, so the typed text, the colored text under it and the 17 marks below all line up, and the cursor shows where
// you are when correcting a character in the middle.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { checkVin, groupVin, vinProblemMessage, VIN_LENGTH } from '@/core/vin/vin';

import { radius, space, useTheme } from '../tokens';
import { fonts } from '../typography';
import { announce } from '../announce';
import { AppText } from './AppText';
import { tr } from '@/core/i18n/i18n';

const MAX_FONT = 20;
const LETTER_SPACING = 1.5;
/** JetBrains Mono: every character is 0.6 of the font size wide. */
const ADVANCE = 0.6;
/** Room for a couple of extra characters, so a VIN pasted with one too many shows what's wrong. */
const MAX_TYPED = VIN_LENGTH + 2;

export function VinField({
  value,
  onChange,
  autoFocus,
  onSubmit,
  onBlur,
}: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  /** Enter on the keyboard: look the VIN up (the field closes the keyboard either way). */
  onSubmit?: () => void;
  onBlur?: () => void;
}) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const check = checkVin(value);
  const message = check.vin.length > 0 ? vinProblemMessage(check) : null;
  const complete = check.problem === null;
  const state: 'empty' | 'typing' | 'ok' | 'warn' | 'error' =
    check.vin.length === 0
      ? 'empty'
      : complete
        ? check.checkDigitOk
          ? 'ok'
          : 'warn'
        : check.problem === 'too_short'
          ? 'typing'
          : check.problem === 'unread_characters'
            ? 'warn'
            : 'error';
  // The message stands under the field, where VoiceOver doesn't look by itself.
  const spoken = state === 'ok' ? 'Looks like a valid VIN.' : state === 'warn' || state === 'error' ? message : null;
  useEffect(() => announce(spoken), [spoken]);
  const accent = { empty: t.borderStrong, typing: t.brand, ok: t.go, warn: t.caution, error: t.stop }[state];
  const slots = Math.max(VIN_LENGTH, check.vin.length);
  // As large as fits: all 17 characters stay on one line on the smallest iPhone.
  const fontSize = width ? Math.min(MAX_FONT, (width / slots - LETTER_SPACING) / ADVANCE) : MAX_FONT;
  const slot = fontSize * ADVANCE + LETTER_SPACING;
  const text = { fontFamily: fonts.mono, fontSize, letterSpacing: LETTER_SPACING };

  return (
    <View style={styles.wrap}>
      <View style={[styles.box, { backgroundColor: t.surface, borderColor: state === 'empty' ? t.fieldBorder : accent }]}>
        <View style={styles.field} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {/* The colored text you see: maker, model and serial number (3-6-8) in turn darker and lighter. */}
          <Text style={[text, styles.shown]} allowFontScaling={false} numberOfLines={1} accessible={false} aria-hidden>
            {groupVin(check.vin).map((g, i) => (
              <Text key={i} style={{ color: i === 1 ? t.muted : t.ink }}>
                {g}
              </Text>
            ))}
          </Text>
          {/* The real input on top: its text is clear, its cursor and selection aren't. */}
          <TextInput
            value={check.vin}
            onChangeText={(typed) =>
              onChange(
                typed
                  .toUpperCase()
                  .replace(/[^A-Z0-9?]/g, '')
                  .slice(0, MAX_TYPED),
              )
            }
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            autoFocus={autoFocus}
            returnKeyType="search"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={onSubmit}
            onBlur={onBlur}
            allowFontScaling={false}
            accessibilityLabel={tr('VIN, 17 characters')}
            accessibilityHint={message ?? undefined}
            selectionColor={t.brand}
            cursorColor={t.brand}
            style={[text, StyleSheet.absoluteFill, styles.input]}
          />
        </View>
        <View style={styles.icon}>
          {state === 'ok' ? <Ionicons name="checkmark-circle" size={22} color={t.go} /> : null}
          {state === 'warn' ? <Ionicons name="alert-circle" size={22} color={t.caution} /> : null}
          {state === 'error' ? <Ionicons name="close-circle" size={22} color={t.stop} /> : null}
        </View>
        {/* One mark per character, filling up like the app's other gauges. */}
        <View style={styles.marks} pointerEvents="none" accessible={false}>
          {Array.from({ length: slots }, (_, i) => (
            <View
              key={i}
              style={[styles.mark, { width: slot - 3, marginRight: 3, backgroundColor: i < check.vin.length ? accent : t.sunken }]}
            />
          ))}
        </View>
      </View>
      <View style={styles.meta}>
        <AppText variant="caption" tone={state === 'error' ? 'stop' : state === 'warn' ? 'caution' : 'muted'} style={styles.message}>
          {message ?? (state === 'ok' ? 'Looks like a valid VIN.' : 'Letters and numbers only. VINs never use I, O or Q.')}
        </AppText>
        <AppText variant="caption" tone="faint" style={styles.count}>
          {check.vin.length}/{VIN_LENGTH}
        </AppText>
      </View>
    </View>
  );
}

const HEIGHT = 64;

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HEIGHT,
    borderWidth: 2,
    borderRadius: radius.md,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    gap: space.xs,
  },
  field: { flex: 1, height: HEIGHT - 4, justifyContent: 'center' },
  shown: { position: 'absolute', left: 0, right: 0 },
  input: { padding: 0, color: 'transparent', backgroundColor: 'transparent' },
  icon: { width: 24, alignItems: 'center' },
  marks: { position: 'absolute', left: space.lg, bottom: 10, flexDirection: 'row' },
  mark: { height: 3, borderRadius: 1.5 },
  meta: { flexDirection: 'row', gap: space.sm },
  message: { flex: 1 },
  count: { fontVariant: ['tabular-nums'] },
});
