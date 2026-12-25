// How a listing warning sign looks wherever it's shown (listing card on the car report, verdict).
import type { ListingFlagMatch } from '@/core/listing/matchListingFlags';
import type { SignalColor } from '@/design/tokens';

export const FLAG_COLOR: Record<string, SignalColor> = { scam: 'stop', critical: 'stop', major: 'warn', caution: 'caution' };
export const FLAG_LABEL: Record<string, string> = { scam: 'Scam pattern', critical: 'Serious warning', major: 'Needs proof', caution: 'Worth asking' };

/** The tag for one sign: the price one says what it is (same words as the price check and compare). */
export const flagTagLabel = (m: ListingFlagMatch): string =>
  m.flag.id === 'price_far_below_similar' ? 'Far below typical' : FLAG_LABEL[m.flag.severity];
