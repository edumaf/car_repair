// Small app-wide flags loaded once from app_meta at startup (onboarding done, paywall already shown, premium, side of the garage).
// Kept outside React so the root layout can read them synchronously after initDatabase.
import type { Side } from '@/core/side';

type Flags = {
  onboardingDone: boolean;
  firstPaywallShown: boolean;
  simulatePremium: boolean;
  analyticsOff: boolean;
  /** The half of the garage in front: buying or selling. */
  side: Side;
  /**
   * Whose car is being added. Not the same as `side`: after buying one the garage is on "Selling", and the next car they
   * check at a seller must not be saved as their own. Only the garage's "Add my car" and the switch on "Add a car" set "sell".
   */
  adding: Side;
  /** The last inspection was started as the quick check: that one comes first next time. */
  quickFirst: boolean;
  /** May pictures go to the AI company? Null until asked (features/ai/askAi.ts). */
  aiAllowed: boolean | null;
};

const flags: Flags = {
  onboardingDone: false,
  firstPaywallShown: false,
  simulatePremium: false,
  analyticsOff: false,
  side: 'buy',
  adding: 'buy',
  quickFirst: false,
  aiAllowed: null,
};
const listeners = new Set<(f: Flags) => void>();

export const getFlags = (): Readonly<Flags> => flags;
export function setFlags(patch: Partial<Flags>): void {
  Object.assign(flags, patch);
  listeners.forEach((l) => l({ ...flags }));
}
export function onFlagsChange(l: (f: Flags) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
