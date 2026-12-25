import { FIXTURE_REPORTS } from '../api/mocks/mockClients';
import { mergeReport } from './mergeReport';

describe('mergeReport', () => {
  const saved = FIXTURE_REPORTS.altima_2013;

  it('keeps the saved part when NHTSA could not give it this time', () => {
    const merged = mergeReport(saved, { ...saved, recalls: [], complaints: null, safety: null, fetchedAt: 9 });
    expect(merged.recalls).toEqual([]); // "none found" is an answer
    expect(merged.complaints).toBe(saved.complaints);
    expect(merged.safety).toBe(saved.safety);
    expect(merged.fetchedAt).toBe(9);
  });

  it('keeps what it had when NHTSA only answered in part, and says what is still missing', () => {
    const [first, ...others] = saved.recalls!;
    const part = { ...saved, recalls: [first], safety: null, incomplete: ['names', 'safety'] as ('names' | 'safety')[] };
    const merged = mergeReport(saved, part);
    expect(merged.recalls).toBe(saved.recalls);
    expect(merged.incomplete).toBeUndefined();
    expect(others.length).toBeGreaterThan(0);
    // Nothing better saved: it stays incomplete, so the page offers to try again.
    expect(mergeReport({ ...saved, recalls: [], safety: null }, part)).toMatchObject({ recalls: [first], incomplete: ['names', 'safety'] });
    // A full answer replaces everything.
    expect(mergeReport(part, saved).incomplete).toBeUndefined();
  });

  it('takes the new report as it is for a first load', () => {
    const fresh = { ...saved, recalls: null };
    expect(mergeReport(null, fresh)).toBe(fresh);
  });
});
