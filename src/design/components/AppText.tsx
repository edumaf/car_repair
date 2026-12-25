import { Children, type ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { useTheme, type SignalColor, type Theme } from '../tokens';
import { type, type TypeVariant } from '../typography';
import { curlyQuotes, tr } from '@/core/i18n/i18n';

type Tone =
  'ink' | 'muted' | 'faint' | 'brand' | 'go' | 'caution' | 'warn' | 'stop' | 'slate' | 'onBrand' | 'onNight' | 'onNightMuted' | 'lane';

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  align?: 'left' | 'center' | 'right';
  /** Names that must never be translated (brand and product names, e.g. a wiper line called "Winter"). */
  raw?: boolean;
}

const toneColor = (t: Theme, tone: Tone) => (tone in t.text ? t.text[tone as SignalColor] : t[tone as Exclude<Tone, SignalColor>]);

const shown = (text: string) => curlyQuotes(tr(text));

/** Translates plain string children (the English text is the key, see core/i18n). */
function translate(children: ReactNode): ReactNode {
  if (typeof children === 'string') return shown(children);
  if (Array.isArray(children)) return Children.map(children, (c) => (typeof c === 'string' ? shown(c) : c));
  return children;
}

/** All text goes through this, so fonts, colors, system font scaling and translation stay consistent. */
export function AppText({ variant = 'body', tone = 'ink', align, style, children, raw, ...rest }: AppTextProps) {
  const t = useTheme();
  // Huge display headlines still grow with the system text size, but capped so they can't push the screen apart.
  const maxScale = rest.maxFontSizeMultiplier ?? (variant === 'hero' ? 1.3 : variant === 'display' ? 1.6 : undefined);
  return (
    <Text
      // A title is a heading: VoiceOver users jump from one to the next.
      accessibilityRole={variant === 'title' ? 'header' : undefined}
      {...rest}
      maxFontSizeMultiplier={maxScale}
      style={[type[variant], { color: toneColor(t, tone), textAlign: align }, style]}>
      {raw ? children : translate(children)}
    </Text>
  );
}
