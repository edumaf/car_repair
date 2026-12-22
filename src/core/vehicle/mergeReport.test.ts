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

  it('takes the new report as it is for a first load', () => {
    const fresh = { ...saved, recalls: null };
    expect(mergeReport(null, fresh)).toBe(fresh);
  });
});
