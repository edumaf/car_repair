import altima from '../api/mocks/fixtures/altima_2013.json';
import type { EuropeData } from '../europe/europe';
import type { Recall, VehicleReport } from '../vehicle/types';
import { compactCount, gaugeSegments, reportLamps, type LampId } from './lamps';

const base: VehicleReport = { ...(altima as unknown as VehicleReport), coverage: 'nhtsa' };
const byId = (lamps: ReturnType<typeof reportLamps>) =>
  Object.fromEntries(lamps.map((l) => [l.id, l])) as Record<LampId, (typeof lamps)[number]>;

describe('compactCount', () => {
  it.each([
    [0, '0'],
    [950, '950'],
    [1000, '1k'],
    [2315, '2.3k'],
    [9999, '9.9k'],
    [12000, '12k'],
    [123456, '123k'],
  ])('%i → %s', (n, out) => expect(compactCount(n)).toBe(out));
  it('uses a comma where the region does', () => expect(compactCount(2315, ',')).toBe('2,3k'));
});

describe('reportLamps', () => {
  it('always gives the four lamps in the same order', () => {
    expect(reportLamps({ report: base, knownProblems: 2, modelPageMayFit: true }).map((l) => l.id)).toEqual([
      'problems',
      'recalls',
      'complaints',
      'crash',
    ]);
  });

  it('a US car with recalls, complaints and a 5-star rating lights up', () => {
    const l = byId(reportLamps({ report: base, knownProblems: 2, modelPageMayFit: true }));
    expect(l.problems).toMatchObject({ state: 'lit', badge: '2' });
    expect(l.recalls.badge).toBe(String(base.recalls!.length));
    expect(['lit', 'alert']).toContain(l.recalls.state);
    expect(l.complaints).toMatchObject({ state: 'lit', badge: compactCount(base.complaints!.total) });
    expect(l.crash).toMatchObject({ state: 'good', badge: '5★' });
  });

  it('recalls go red only when NHTSA says don’t drive or park outside', () => {
    const recall = (over: Partial<Recall>): Recall => ({ ...base.recalls![0], parkIt: false, parkOutside: false, ...over });
    const plain = byId(reportLamps({ report: { ...base, recalls: [recall({})] }, knownProblems: null, modelPageMayFit: false }));
    expect(plain.recalls.state).toBe('lit');
    const park = byId(
      reportLamps({ report: { ...base, recalls: [recall({ parkIt: true })] }, knownProblems: null, modelPageMayFit: false }),
    );
    expect(park.recalls.state).toBe('alert');
  });

  it('nothing found stays dim (never green: no recalls doesn’t make a car safe)', () => {
    const l = byId(
      reportLamps({
        report: { ...base, recalls: [], complaints: { ...base.complaints!, total: 0, groups: [] } },
        knownProblems: 0,
        modelPageMayFit: true,
      }),
    );
    expect(l.recalls).toMatchObject({ state: 'dim', badge: '0', note: 'None found' });
    expect(l.complaints).toMatchObject({ state: 'dim', note: 'None on file' });
    expect(l.problems).toMatchObject({ state: 'dim', note: 'None listed' });
  });

  it('crash rating: 4–5 green, 3 amber, 1–2 red, none dim', () => {
    const crash = (overall: number | null) =>
      byId(
        reportLamps({
          report: { ...base, safety: overall ? { ...base.safety!, overall } : null },
          knownProblems: null,
          modelPageMayFit: false,
        }),
      ).crash;
    expect(crash(4).state).toBe('good');
    expect(crash(3).state).toBe('lit');
    expect(crash(2).state).toBe('alert');
    expect(crash(null)).toMatchObject({ state: 'dim', note: 'Not rated' });
    const failed = { ...base, safety: null, incomplete: ['safety' as const] };
    expect(byId(reportLamps({ report: failed, knownProblems: 0, modelPageMayFit: false })).crash).toMatchObject({
      state: 'off',
      note: 'Couldn’t load',
    });
  });

  it('a US car picked by name: the official lamps ask for the VIN', () => {
    const report = { ...base, coverage: 'none' as const, decode: { ...base.decode, vin: null } };
    const l = byId(reportLamps({ report, knownProblems: 1, modelPageMayFit: true }));
    for (const id of ['recalls', 'complaints', 'crash'] as const) expect(l[id]).toMatchObject({ state: 'off', note: 'Needs the VIN' });
    expect(l.problems).toMatchObject({ state: 'lit', badge: '1' });
  });

  it('a car added by VIN that NHTSA doesn’t know: says so, never "add the VIN"', () => {
    const report = { ...base, coverage: 'none' as const, decode: { ...base.decode, vin: 'WVWZZZ1KZBW123456' } };
    const l = byId(reportLamps({ report, knownProblems: 1, modelPageMayFit: true }));
    for (const id of ['recalls', 'complaints', 'crash'] as const) expect(l[id]).toMatchObject({ state: 'off', note: 'No US data' });
  });

  describe('a car outside the US uses the European data', () => {
    const recall = { id: '1', from: 2008, to: 2014, part: 'airbag', risk: 'fragments', published: 2024, en: '', ro: null, url: null };
    const lamps = (europe: EuropeData, modelPageMayFit = false) =>
      reportLamps({ report: { ...base, coverage: 'none' }, knownProblems: 1, modelPageMayFit, europe });

    it('counts recalls, shows the share that fails the yearly inspection, and the US stars', () => {
      const list = lamps({
        recalls: [recall],
        inspection: { tests: 900, fail: 38, avg: 30, worse: [['springs', 6, 3]] },
        crash: { us: { stars: 5, year: 2015 }, eu: { year: 2019, url: 'https://www.euroncap.com/' } },
      });
      expect(list.map((l) => l.id)).toEqual(['problems', 'recalls', 'inspection', 'crash']);
      expect(byId(list)).toMatchObject({
        recalls: { state: 'lit', badge: '1' },
        inspection: { state: 'lit', badge: '38%' },
        crash: { state: 'good', badge: '5★' },
      });
    });

    it('never green for the inspection, and a Euro NCAP page only says there is a test to open', () => {
      const l = byId(
        lamps({
          recalls: [],
          inspection: { tests: 900, fail: 20, avg: 30, worse: [] },
          crash: { eu: { year: 2019, url: 'https://www.euroncap.com/' } },
        }),
      );
      expect(l.recalls).toMatchObject({ state: 'dim', badge: '0', note: 'None found' });
      expect(l.inspection).toMatchObject({ state: 'info', badge: '20%' });
      expect(l.crash).toMatchObject({ state: 'info', badge: '2019', note: 'Euro NCAP' });
    });

    it('says plainly when a source has nothing, or when we can’t match the car', () => {
      const nothing = byId(lamps({ recalls: [], inspection: null, crash: null }));
      expect(nothing.inspection).toMatchObject({ state: 'dim', note: 'Too few tests' });
      expect(nothing.crash).toMatchObject({ state: 'dim', note: 'Not online' });
      const unknown = { recalls: null, inspection: null, crash: null };
      for (const id of ['recalls', 'inspection', 'crash'] as const) {
        expect(byId(lamps(unknown, true))[id]).toMatchObject({ state: 'off', note: 'Pick the model' });
        expect(byId(lamps(unknown))[id]).toMatchObject({ state: 'off', note: 'Not in our data' });
      }
    });
  });

  it('sections that couldn’t load say so', () => {
    const l = byId(reportLamps({ report: { ...base, recalls: null, complaints: null }, knownProblems: null, modelPageMayFit: true }));
    expect(l.recalls).toMatchObject({ state: 'off', note: 'Couldn’t load' });
    expect(l.complaints).toMatchObject({ state: 'off', note: 'Couldn’t load' });
    expect(l.problems).toMatchObject({ state: 'off', note: 'Pick the model' });
  });

  it('no model page and none possible', () => {
    expect(byId(reportLamps({ report: base, knownProblems: null, modelPageMayFit: false })).problems.note).toBe('Not in our data');
  });
});

describe('gaugeSegments', () => {
  it.each([
    [0, 54, 0],
    [1, 54, 1],
    [2, 54, 1],
    [27, 54, 9],
    [53, 54, 17],
    [54, 54, 18],
    [3, 0, 0],
  ])('%i of %i → %i of 18', (checked, total, lit) => expect(gaugeSegments(checked, total, 18)).toBe(lit));
});

describe('too new generation', () => {
  it('shows a dim lamp that says so, with no count', () => {
    const l = reportLamps({ report: null, knownProblems: 0, modelPageMayFit: true, tooNew: true })[0];
    expect(l).toEqual({ id: 'problems', state: 'dim', badge: null, note: 'Too new' });
  });
});
