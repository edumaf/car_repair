// What the person uses the app for (first question of the welcome, changeable in Settings). It only decides what is
// shown first: a dealer sees the stock and the money, someone selling their own car sees the selling plan. Pure TS.
export const ROLES = ['buyer', 'seller', 'dealer'] as const;
export type Role = (typeof ROLES)[number];

export const roleFrom = (saved: string | null | undefined): Role => ROLES.find((r) => r === saved) ?? 'buyer';

/** The welcome question's answer → role. Browsing, buying today or having a problem with your own car: a buyer. */
export const roleOfStage = (stage: string | undefined): Role => (stage === 'dealer' || stage === 'seller' ? stage : 'buyer');
