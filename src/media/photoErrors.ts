// A photo that couldn't be taken: say why, and offer the way to the camera switch.
import { Linking } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { errorText, showAlert } from '@/design/alert';

import { PhotoPermissionError } from './photos';

/** The app's own page in the phone's Settings, with its camera switch. */
export const openPhoneSettings = (): void => void Linking.openSettings().catch(() => undefined);

export function tellPhotoFailed(e: unknown, title: string): void {
  if (!(e instanceof PhotoPermissionError)) return showAlert(title, errorText(e));
  showAlert('Permission needed', tr('{message} Turn it on in Settings.', { message: tr(e.message) }), [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open Settings', onPress: openPhoneSettings },
  ]);
}
