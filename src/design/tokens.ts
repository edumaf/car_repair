// Design tokens (CLAUDE.md §12): light-first "workshop" look, white space, thin borders instead of shadows,
// traffic-light colors used sparingly and always with an icon + words.
import { useColorScheme } from 'react-native';

import type { Severity, Verdict } from '@/core/types';

export const withAlpha = (hex: string, alpha: number) =>
  hex +
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();

const base = {
  brand: '#1F6FEB',
  go: '#16A34A',
  caution: '#F59E0B',
  warn: '#EA580C',
  stop: '#DC2626',
  slate: '#64748B',
};

function palette(scheme: 'light' | 'dark') {
  const light = scheme === 'light';
  const ink = light ? '#15171A' : '#F2F3F4';
  const bg = light ? '#F7F6F2' : '#111315';
  const surface = light ? '#FFFFFF' : '#1B1E21';
  return {
    scheme,
    bg,
    surface,
    /** A recessed surface: inputs, track of bars. */
    sunken: light ? '#EFEDE7' : '#16191C',
    ink,
    // Quieter than ink, but still readable in sunlight (at least 4.5:1 on every surface, see tokens.test.ts).
    muted: withAlpha(ink, light ? 0.66 : 0.64),
    faint: withAlpha(ink, light ? 0.61 : 0.55),
    border: light ? '#E4E1D9' : '#2A2E33',
    borderStrong: light ? '#CFCBC0' : '#3A3F45',
    /** Around a box you type in: 3:1 against it, so an empty one can be found in the sun and in dark mode. */
    fieldBorder: light ? '#8F939B' : '#6E757E',
    ...base,
    /** Brand blue is slightly lighter on dark for contrast. */
    brand: light ? base.brand : '#4C8DF6',
    onBrand: '#FFFFFF',
    /** The signal colors as words: the lamps themselves are too bright to read as small text. */
    text: light
      ? { brand: '#1A5FD0', go: '#11733A', caution: '#A14A07', warn: '#B23A0A', stop: '#C21D1D', slate: '#566376' }
      : { brand: '#6BA1F8', go: '#22C55E', caution: '#F59E0B', warn: '#F97316', stop: '#F87171', slate: '#94A3B8' },
    /** The same as a filled button or chip with white words on it (amber takes dark words). */
    fill: { brand: base.brand, go: '#15803D', caution: base.caution, warn: '#C2410C', stop: base.stop, slate: '#566376' },
    /** Very light tints behind signal-colored content. */
    tint: {
      brand: withAlpha(base.brand, light ? 0.08 : 0.18),
      go: withAlpha(base.go, light ? 0.1 : 0.2),
      caution: withAlpha(base.caution, light ? 0.14 : 0.22),
      warn: withAlpha(base.warn, light ? 0.1 : 0.2),
      stop: withAlpha(base.stop, light ? 0.08 : 0.2),
      slate: withAlpha(base.slate, light ? 0.1 : 0.22),
    },
    /**
     * "Night road" hero panels (garage, check, onboarding): a deep blue-black that stays dark in both themes,
     * with white line-art cars and road-paint yellow lane marks. Used for a few hero areas only.
     */
    night: light ? '#0E1A2B' : '#0A121E',
    nightRaised: light ? '#182840' : '#142236',
    onNight: '#F4F7FB',
    onNightMuted: 'rgba(244,247,251,0.68)',
    lane: '#FFC83D',
    /** Unlit lamp of the VerdictSignal. */
    lampOff: light ? '#DAD6CC' : '#2C3035',
  };
}

export const themes = { light: palette('light'), dark: palette('dark') };
export type Theme = ReturnType<typeof palette>;
export type SignalColor = 'go' | 'caution' | 'warn' | 'stop' | 'slate' | 'brand';

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? themes.dark : themes.light;
}

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const hairline = 1;
/** Minimum touch target (CLAUDE.md §12 accessibility). */
export const minTouch = 44;

export const verdictColor: Record<Verdict, SignalColor> = {
  WALK_AWAY: 'stop',
  GET_PRO_INSPECTION: 'warn',
  NEGOTIATE: 'caution',
  LOOKS_GOOD_SO_FAR: 'go',
  INCOMPLETE: 'slate',
};

export const severityColor: Record<Severity, SignalColor> = {
  info: 'slate',
  minor: 'caution',
  major: 'warn',
  critical: 'stop',
};
