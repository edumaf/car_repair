import { firstForYou, WORRIES, worryFrom } from './firstForYou';

const fresh = { checked: 0, hasListing: false, comparables: 0, knownProblems: 5 };

describe('firstForYou', () => {
  it('puts what worries the buyer first', () => {
    expect(WORRIES.map((w) => firstForYou(w, fresh)?.id)).toEqual(['model', 'price', 'listing', 'papers']);
    expect(firstForYou(null, fresh)).toBeNull();
    expect(worryFrom('something old')).toBeNull();
  });
  it('goes away once done, or when there is nothing to show', () => {
    expect(firstForYou('scams', { ...fresh, hasListing: true })).toBeNull();
    expect(firstForYou('overpaying', { ...fresh, comparables: 3 })).toBeNull();
    expect(firstForYou('paperwork', { ...fresh, checked: 1 })).toBeNull();
    expect(firstForYou('hidden', { ...fresh, checked: 1 })).toBeNull();
    expect(firstForYou('hidden', { ...fresh, knownProblems: null })).toBeNull();
    expect(firstForYou('hidden', { ...fresh, knownProblems: 0 })).toBeNull();
  });
});
