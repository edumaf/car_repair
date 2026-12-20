import { FIELD_FLAGS, LISTING_FLAGS } from '@/core/data/seed';
import { tr } from '@/core/i18n/i18n';

import { FLAG_COLOR, FLAG_LABEL, flagTagLabel } from './listingFlagStyle';

describe('listing warning-sign tags', () => {
  it('the price sign says "Far below typical", like the price check and compare', () => {
    const f = FIELD_FLAGS.find((x) => x.id === 'price_far_below_similar')!;
    const flag = { id: f.id, match: [], severity: f.severity, explanation: f.explanation, ask_seller: f.ask_seller };
    expect(flagTagLabel({ flag, matched: [] })).toBe('Far below typical');
  });

  it('every sign has a color and a label for its severity', () => {
    for (const f of [...LISTING_FLAGS, ...FIELD_FLAGS]) {
      expect(FLAG_COLOR[f.severity]).toBeDefined();
      expect(FLAG_LABEL[f.severity]).toBeDefined();
      expect(tr(FLAG_LABEL[f.severity])).toBeTruthy();
    }
  });
});
