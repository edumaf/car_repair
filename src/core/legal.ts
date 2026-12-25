// Public pages the App Store asks for, shown in Settings and on the paywall once they exist (npm run release-check).
export const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? '';
/** Apple's own page with the user's subscriptions. */
export const MANAGE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
/** Apple's own page to ask for money back: only Apple can refund a purchase. */
export const REFUND_URL = 'https://reportaproblem.apple.com';
