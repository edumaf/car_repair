import { PART_CATEGORIES } from '@/core/data/parts';

import { PART_ART } from './PartLamp';

describe('part lamps', () => {
  it('every part category in data/parts.json has its own drawing', () => {
    const missing = PART_CATEGORIES.map((c) => c.id).filter((id) => !PART_ART[id]);
    expect(missing).toEqual([]);
  });

  it('no drawing for a category that no longer exists', () => {
    const ids = new Set(PART_CATEGORIES.map((c) => c.id));
    expect(Object.keys(PART_ART).filter((id) => !ids.has(id))).toEqual([]);
  });
});
