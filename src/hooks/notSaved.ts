// What to say when a save on this phone fails (the usual reason: its storage is full).
import { showAlert } from '@/design/alert';

/** For mutations whose screen shows its own message. */
export const OWN_ERROR = { ownError: true } as const;

/** One message, also when several saves fail together. */
let lastShown = 0;
export function tellNotSaved(meta?: Record<string, unknown>, now = Date.now()): void {
  if (meta?.ownError || now - lastShown < 3000) return;
  lastShown = now;
  showAlert('Couldn’t save', 'Your last change was not saved. Your phone’s storage may be full: free some space, then try again.');
}
