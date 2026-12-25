import { curlyQuotes, tr } from '../i18n/i18n';
import { CHECKLIST_ITEMS, LISTING_FLAGS } from '../data/seed';
import { PPI_QUESTION, negotiationScript, politeNo, roundTo50, sellerQuestions, repairsTooMuch, suggestedOffer } from './negotiation';

describe('sellerQuestions', () => {
  it('combines flags, problem items, recalls and always the PPI question (deduped)', () => {
    const flag = LISTING_FLAGS.find((f) => f.id === 'tmu')!;
    const item = CHECKLIST_ITEMS.find((i) => i.id === 'tire_tread')!;
    const q = sellerQuestions({ listingFlags: [flag, flag], problemItems: [item], recalls: [{ campaign: '20V314000' }] });
    expect(q[0]).toBe(flag.ask_seller);
    expect(q[1]).toBe(item.ask_seller);
    expect(q[2]).toBe('Has recall 20V314000 been completed? Can you show me the paperwork?');
    expect(q[q.length - 1]).toBe(PPI_QUESTION);
    expect(q).toHaveLength(4);
  });

  it('combines many recalls into one question, and skips the PPI question if a listing question covers it', () => {
    const recalls = ['A', 'B', 'C', 'D'].map((campaign) => ({ campaign }));
    const ppiFlag = LISTING_FLAGS.find((f) => /pre-?purchase inspection/i.test(f.ask_seller));
    const q = sellerQuestions({ listingFlags: ppiFlag ? [ppiFlag] : [], problemItems: [], recalls });
    expect(q.filter((x) => /recall/i.test(x))).toEqual([
      'There are 4 recalls for this model. Have they all been done? Can you show me the dealer paperwork?',
    ]);
    if (ppiFlag) expect(q).not.toContain(PPI_QUESTION);
  });

  it('has a real question for every check, and asks about recalls once', () => {
    for (const i of CHECKLIST_ITEMS) {
      expect(i.ask_seller).toMatch(/\?$/);
      expect(sellerQuestions({ listingFlags: [], problemItems: [i], recalls: [] })[0]).toBe(tr(i.ask_seller));
    }
    const recallCheck = CHECKLIST_ITEMS.find((i) => i.id === 'open_recalls')!;
    expect(sellerQuestions({ listingFlags: [], problemItems: [recallCheck], recalls: [{ campaign: '20V314000' }] })).toEqual([
      'Has recall 20V314000 been completed? Can you show me the paperwork?',
      PPI_QUESTION,
    ]);
  });
});

describe('suggestedOffer', () => {
  type Range = { low: number; high: number };
  it.each<[number | null, Range | null, Range | null, number | null]>([
    [10000, { low: 400, high: 900 }, null, 9350], // 10000 − 650
    [10000, { low: 410, high: 900 }, null, 9350], // 9345 → rounds to 9350
    [10000, { low: 3000, high: 5000 }, { low: 7500, high: 10500 }, 7500], // never under what similar cars cost
    [10000, { low: 100, high: 200 }, { low: 12000, high: 14000 }, 9850], // already priced under the fair range: repairs still come off
    [9900, { low: 700, high: 1200 }, { low: 7100, high: 7850 }, 7100], // too dear: from the top of the fair range, not from the price asked
    [9900, null, { low: 7100, high: 7850 }, 7850], // nothing wrong with it, only the price
    [7500, null, { low: 7100, high: 7850 }, null], // a fair price and no repairs: nothing to take off
    [500, { low: 3000, high: 5000 }, null, null], // "would you take $0?" is no offer
    [1500, { low: 700, high: 900 }, null, null],
    [null, { low: 100, high: 200 }, null, null],
    [10000, null, null, null],
  ])('asking %p, repairs %p, similar cars %p → %p', (asking, est, fair, out) => {
    expect(suggestedOffer(asking, est, fair)).toBe(out);
  });

  it('says when the repairs cost too much for any offer', () => {
    expect(repairsTooMuch(1500, { low: 700, high: 900 })).toBe(true);
    expect(repairsTooMuch(10000, { low: 700, high: 900 })).toBe(false);
    expect(repairsTooMuch(null, { low: 700, high: 900 })).toBe(false);
  });

  it('rounds to $50', () => {
    expect(roundTo50(9324)).toBe(9300);
    expect(roundTo50(9325)).toBe(9350);
  });
});

describe('negotiationScript', () => {
  const base = { issues: ['worn tires', 'brake problems'], estimate: { low: 700, high: 1500 }, offer: 9350 };
  it('friendly and firm tones mention the issues, the range and the offer', () => {
    const f = negotiationScript('friendly', base);
    const m = negotiationScript('firm', base);
    for (const s of [f, m]) {
      expect(s).toContain('worn tires and brake problems, which');
      expect(s).toContain('$700–$1,500');
      expect(s).toContain('$9,350');
    }
    expect(f).not.toEqual(m);
  });

  it('says there is more when the price range covers more than the two it names', () => {
    expect(negotiationScript('firm', { ...base, issues: [...base.issues, 'dents and scratches'] })).toContain(
      'worn tires, brake problems and other issues, which',
    );
  });

  it('names every problem so that it reads well in the sentence and on its own', () => {
    for (const i of CHECKLIST_ITEMS) {
      expect(i.problem).toMatch(/^(?:[a-z]|VIN |12V |EV )/); // no capital inside a sentence
      expect(i.problem).not.toMatch(/\bno problem|normal|\bOK\b|plausible/);
      expect(politeNo([i.problem])).toContain(`showed ${curlyQuotes(tr(i.problem))}, so`);
    }
    expect(politeNo([])).toBe('Thanks for your time, but this isn’t the right car for me.');
  });

  it('works without an offer or estimate', () => {
    expect(negotiationScript('friendly', { issues: ['worn tires'], estimate: null, offer: null })).toMatch(
      /worn tires\. Is there some room on the price\?$/,
    );
  });

  it('talks about the price alone when nothing is wrong with the car', () => {
    const say = negotiationScript('firm', { issues: [], estimate: null, offer: 7850, fair: { low: 7100, high: 7850 } });
    expect(say).toBe('I’m interested, but similar cars I found cost $7,100–$7,850. My offer is $7,850.');
  });

  it('promises nothing for today when a mechanic has to look first', () => {
    for (const tone of ['friendly', 'firm'] as const) {
      const say = negotiationScript(tone, { ...base, mechanicFirst: true });
      expect(say).toMatch(/my mechanic finds nothing more/);
      expect(say).not.toMatch(/today/);
    }
  });

  it('never says "and" twice in a row', () => {
    const say = (issues: string[]) => negotiationScript('friendly', { issues, estimate: null, offer: null });
    expect(say(['worn tires', 'dents and scratches'])).toContain('worn tires, plus dents and scratches');
    expect(say(['worn tires', 'worn brakes'])).toContain('worn tires and worn brakes');
  });
});
