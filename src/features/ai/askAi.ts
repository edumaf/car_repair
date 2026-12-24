// Permission before a picture leaves the phone. Apple's rule 5.1.2(i): name the AI company and get a clear yes first;
// a line in the privacy policy isn't enough. Asked once, before the first photo; Settings can change the answer.
import { Platform } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { saveFlag } from '@/db/db';
import { showAlert } from '@/design/alert';
import { getFlags } from '@/state/appFlags';

/** Whose AI reads the pictures. Keep in step with VISION_PROVIDER on the server and with the privacy policy. */
export const AI_COMPANY = 'Anthropic';

/** True when pictures may be sent: allowed before, or allowed now. */
export function askAi(): Promise<boolean> {
  // (The browser preview has no alert box, and nothing is sent from it.)
  if (getFlags().aiAllowed || Platform.OS === 'web') return Promise.resolve(true);
  return new Promise((resolve) => {
    const answer = (yes: boolean) => () => {
      saveFlag('aiAllowed', yes).catch(() => undefined);
      resolve(yes);
    };
    showAlert(
      'Let AI look at your pictures?',
      tr(
        'The app sends the picture through our server to {company}, whose AI reads it. The location is removed first and we don’t keep the picture. You can change this in Settings.',
        { company: AI_COMPANY },
      ),
      [
        { text: 'Not now', style: 'cancel', onPress: answer(false) },
        { text: 'Allow', onPress: answer(true) },
      ],
    );
  });
}
