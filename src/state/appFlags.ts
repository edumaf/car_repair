// Small app-wide flags loaded once from app_meta at startup (onboarding done, paywall already shown, premium, role).
// Kept outside React so the root layout can read them synchronously after initDatabase.
import type { Worry } from '@/core/report/firstForYou';
import type { Role } from '@/core/role';
import type { SellerType } from '@/core/types';

type Flags = {
  onboardingDone: boolean;
  firstPaywallShown: boolean;
  simulatePremium: boolean;
  analyticsOff: boolean;
  role: Role;
  /** "What worries you most?" (welcome). */
  worry: Worry | null;
  /** "Who's selling?" (welcome): already filled in for the first car, not for the ones after it. */
  firstSeller: SellerType;
};

const flags: Flags = {
  onboardingDone: false,
  firstPaywallShown: false,
  simulatePremium: false,
  analyticsOff: false,
  role: 'buyer',
  worry: null,
  firstSeller: 'unknown',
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
