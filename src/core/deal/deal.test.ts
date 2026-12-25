import { daysBetween, formatDay, monthGrid, today } from './day';
import { costKindOf, dealOf, isMine, priceWanted, resellsCars, stageOf, stockOf } from './deal';

const base = {
  id: 'a',
  status: 'considering' as const,
  purpose: 'buy' as const,
  askingPrice: null,
  paidPrice: null,
  paidOn: null,
  targetPrice: null,
  goalProfit: null,
  soldPrice: null,
  soldOn: null,
};
const bought = { ...base, status: 'bought' as const, paidPrice: 5000, paidOn: '2026-12-01' };
const NOW = '2026-12-22';

describe('stage', () => {
  it.each([
    ['just looking', base, 'looking'],
    ['passed on', { ...base, status: 'passed' as const }, 'passed'],
    ['bought', bought, 'stock'],
    ['my own car for sale', { ...base, purpose: 'sell' as const }, 'stock'],
    ['sold, price not written', { ...base, purpose: 'sell' as const, soldOn: NOW }, 'sold'],
    ['sold', { ...bought, soldPrice: 6000 }, 'sold'],
  ])('%s', (_n, car, stage) => {
    expect(stageOf(car)).toBe(stage);
    expect(isMine(car)).toBe(stage === 'stock' || stage === 'sold');
  });
});

describe('buying to resell', () => {
  it.each([
    ['nothing yet', [], false],
    ['one car to drive', [bought, base], false],
    ['a car for sale of their own', [{ ...base, purpose: 'sell' as const }, base], false],
    ['wants a profit on one', [{ ...base, targetPrice: 7000 }], true],
    ['bought two', [bought, { ...bought, soldPrice: 6000 }], true],
  ])('%s', (_n, cars, resells) => expect(resellsCars(cars)).toBe(resells));
});

describe('the money in a car', () => {
  it('adds the costs to the price paid', () => {
    const d = dealOf({ ...bought, targetPrice: 6900 }, [{ amount: 300 }, { amount: 450 }], NOW);
    expect(d).toMatchObject({ stage: 'stock', costs: 750, invested: 5750, expected: 1150, profit: null, margin: 20, days: 21 });
  });

  it('is the real profit once sold, and stops counting the days', () => {
    const d = dealOf({ ...bought, targetPrice: 6900, soldPrice: 6500, soldOn: '2026-12-11' }, [{ amount: 500 }], NOW);
    expect(d).toMatchObject({ stage: 'sold', profit: 1000, expected: null, days: 10 });
  });

  it('a car added to sell has one price: the one asked for it', () => {
    const own = { ...base, purpose: 'sell' as const, askingPrice: 5500, paidPrice: 4000 };
    expect(priceWanted(own)).toBe(5500);
    expect(dealOf(own, [], NOW)).toMatchObject({ expected: 1500 });
    expect(priceWanted({ ...bought, askingPrice: 5200 })).toBeNull(); // that was the seller's price
  });

  it('can be a loss', () => {
    expect(dealOf({ ...bought, soldPrice: 4000 }, [{ amount: 500 }], NOW)).toMatchObject({ profit: -1500, margin: -27 });
  });

  it('says nothing about profit without the price paid', () => {
    const d = dealOf({ ...bought, paidPrice: null, targetPrice: 6900 }, [{ amount: 500 }], NOW);
    expect(d).toMatchObject({ costs: 500, invested: null, expected: null, margin: null });
  });

  it('a car that cost nothing has no margin (never a division by zero)', () => {
    expect(dealOf({ ...bought, paidPrice: 0, targetPrice: 500 }, [], NOW)).toMatchObject({ invested: 0, expected: 500, margin: null });
  });

  it('before buying: the most to pay for the profit wanted', () => {
    expect(dealOf({ ...base, targetPrice: 9000, goalProfit: 1000 }, [{ amount: 700 }], NOW).payAtMost).toBe(7300);
    expect(dealOf({ ...base, targetPrice: 9000 }, [], NOW).payAtMost).toBe(9000);
    expect(dealOf({ ...base, targetPrice: 500, goalProfit: 1000 }, [], NOW).payAtMost).toBe(0);
    expect(dealOf(base, [], NOW).payAtMost).toBeNull();
    expect(dealOf({ ...bought, targetPrice: 9000 }, [], NOW).payAtMost).toBeNull();
    expect(dealOf({ ...base, status: 'passed', targetPrice: 9000 }, [], NOW).payAtMost).toBe(9000); // still what it was worth
  });

  it('a car put back from "bought" has no money in it', () => {
    const d = dealOf({ ...bought, status: 'considering', targetPrice: 9000 }, [{ amount: 100 }], NOW);
    expect(d).toMatchObject({ stage: 'looking', invested: null, expected: null, days: null, payAtMost: 8900 });
  });
});

describe('the stock', () => {
  const cars = [
    { ...bought, id: 'old', paidOn: '2026-10-01' },
    { ...bought, id: 'new' },
    { ...bought, id: 'unpriced', paidPrice: null, paidOn: null },
    { ...bought, id: 'sold', soldPrice: 6000, soldOn: '2026-12-10' },
    { ...bought, id: 'sold-unpriced', paidPrice: null, soldPrice: 6000, soldOn: '2026-12-12' },
    { ...bought, id: 'last-month', soldPrice: 9000, soldOn: '2026-11-30' },
    { ...base, id: 'looking' },
  ];
  it('adds up cars, money and this month’s profit', () => {
    expect(stockOf(cars, { old: [{ amount: 200 }], sold: [{ amount: 100 }] }, NOW)).toEqual({
      count: 3,
      money: 10200,
      unpriced: 1,
      soldThisMonth: 2,
      profitThisMonth: 900,
      soldThisYear: 2,
      profitThisYear: 900 + 9000 - bought.paidPrice!,
      profitMissing: 1,
      oldest: { id: 'old', days: 82 },
    });
  });
  it('on January 1 the work of December is still there, and what is older than a year is not', () => {
    const jan = stockOf([...cars, { ...bought, id: 'old-sale', soldPrice: 9000, soldOn: '2026-01-31' }], {}, '2027-01-01');
    expect(jan).toMatchObject({ soldThisMonth: 0, profitThisMonth: 0, soldThisYear: 2 });
  });
  it('is empty without cars', () => expect(stockOf([], {}, NOW)).toMatchObject({ count: 0, money: 0, oldest: null }));
});

describe('days', () => {
  it('counts whole days, also over the clock changes and New Year', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
  it('is the day on the phone, late in the evening too', () => {
    expect(today(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(today(new Date(2026, 0, 2, 0, 1))).toBe('2026-01-02');
  });
  it('is written the way the region does', () => {
    expect(formatDay('2026-12-03', 'us')).toMatch(/12.*3|Dec/);
    expect(formatDay('2026-12-03', 'ro')).toMatch(/3.*12|3.*dec/i);
  });
  it('lays out a month, Monday or Sunday first', () => {
    const feb = monthGrid(2027, 1);
    expect(feb).toHaveLength(4); // February 2027 starts on a Monday
    expect(feb[0][0]).toBe('2027-02-01');
    const dec = monthGrid(2026, 11); // starts on a Tuesday
    expect(dec[0].slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(monthGrid(2026, 11, true)[0].slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(dec.flat().filter(Boolean)).toHaveLength(31);
    expect(dec.every((w) => w.length === 7)).toBe(true);
  });
});

describe('costKindOf', () => {
  it.each([
    ['ITP', 'papers'],
    ['taxe înmatriculare', 'papers'],
    ['plăcuțe frână față', 'parts'],
    ['front brake pads', 'parts'],
    ['4 anvelope de iarnă', 'parts'],
    ['Schimb ulei și filtre', 'parts'],
    ['spălat și polish', 'cosmetic'],
    ['vopsit aripa', 'cosmetic'],
    ['manoperă distribuție', 'repair'],
    ['transport din Germania', 'transport'],
    ['motorină', 'transport'],
    ['cafea', null],
    ['', null],
  ])('%s → %s', (note, kind) => expect(costKindOf(note)).toBe(kind));
});

describe('what a cost was for', () => {
  it.each([
    ['TVA', 'papers'],
    ['import duty', 'papers'],
    ['taxe vamă', 'papers'],
    ['ITP', 'papers'],
    ['auction fee', 'other'],
    ['taxă licitație', 'other'],
    ['fuel pump', 'parts'],
    ['pompă de benzină', 'parts'],
    ['filtru motorină', 'parts'],
    ['radiator', 'parts'],
    ['head gasket', 'parts'],
    ['fuel to bring it home', 'transport'],
    ['motorină drum', 'transport'],
  ])('%s → %s', (note, kind) => expect(costKindOf(note)).toBe(kind));
});
