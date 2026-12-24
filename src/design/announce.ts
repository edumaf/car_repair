import { AccessibilityInfo } from 'react-native';

import { tr } from '@/core/i18n/i18n';

/** Something changed on the screen that VoiceOver wouldn't notice by itself: a result, an error, the next question. */
export function announce(text: string | null | undefined): void {
  if (text) AccessibilityInfo.announceForAccessibility(tr(text));
}
