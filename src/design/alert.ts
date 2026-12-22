// The iPhone's own alert box, in the app's language. Alert.alert doesn't go through AppText, so its title, message
// and buttons stayed English in the Romanian app; always use this instead (a test forbids Alert.alert elsewhere).
import { Alert, type AlertButton } from 'react-native';

import { tr } from '@/core/i18n/i18n';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  Alert.alert(tr(title), message ? tr(message) : undefined, buttons?.map((b) => ({ ...b, text: b.text ? tr(b.text) : b.text })));
}

/** An error's own text for the user: our errors are written for people, anything else gets a plain sentence. */
export function errorText(e: unknown): string {
  const known = e instanceof Error && ['ApiError', 'PhotoPermissionError', 'UserError'].includes(e.name);
  return known ? e.message : 'Something went wrong. Try again.';
}
