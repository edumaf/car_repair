import ionicons from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';

import { PART_CATEGORIES, rawParts } from './parts';
import { BANNED_PART_WORDS, validateParts } from './partsSchema';

describe('data/parts.json', () => {
  it('is valid', () => {
    expect(validateParts(rawParts)).toEqual([]);
  });

  it('has the categories the owner agreed (2026-12-08)', () => {
    expect(PART_CATEGORIES.map((c) => c.id)).toEqual([
      'brakes',
      'suspension',
      'steering',
      'tires',
      'battery',
      'oil_filters',
      'timing',
      'clutch',
      'spark_plugs',
      'glow_plugs',
      'adblue',
      'wipers',
      'bulbs',
    ]);
  });

  it('uses icons that exist', () => {
    for (const c of PART_CATEGORIES) expect([c.id, c.icon in ionicons]).toEqual([c.id, true]);
  });

  it('says AI-drafted, for the mechanic review', () => {
    expect((rawParts as { _meta: { ai_drafted: boolean; note: string } })._meta.note).toMatch(/AI-drafted.*mechanic/i);
  });

  it('has the Romanian RAR note on lowering springs and coilovers', () => {
    const suspension = PART_CATEGORIES.find((c) => c.id === 'suspension')!;
    for (const id of ['sport', 'coilovers']) {
      const notes = suspension.purposes.find((p) => p.id === id)!.notes ?? [];
      expect(notes.some((n) => n.regions?.includes('ro') && /RAR/.test(n.text))).toBe(true);
    }
  });
});

describe('validateParts catches broken data', () => {
  const clone = () => JSON.parse(JSON.stringify(rawParts));
  it.each<[string, (d: any) => void, RegExp]>([
    ['unknown tier', (d) => (d.categories[0].purposes[0].brands[0].tier = 'cheap'), /tier/],
    ['unknown fuel', (d) => (d.categories[0].fuels = ['petrol']), /fuels/],
    ['duplicate category', (d) => (d.categories[1].id = d.categories[0].id), /duplicate category/],
    ['duplicate purpose', (d) => (d.categories[0].purposes[1].id = d.categories[0].purposes[0].id), /duplicate purpose/],
    ['duplicate brand', (d) => d.categories[0].purposes[0].brands.push(d.categories[0].purposes[0].brands[0]), /duplicate brand/],
    ['"best"', (d) => (d.categories[0].purposes[0].brands[0].known_for = 'The best pads.'), /banned/],
    ['"guaranteed"', (d) => (d.categories[0].purposes[0].summary = 'Guaranteed to fit.'), /banned/],
    ['a percentage', (d) => (d.categories[0].purposes[0].brands[0].known_for = 'Up to 200% brighter.'), /banned/],
    ['a link', (d) => (d.categories[0].notes[0].text = 'Buy at www.example.com'), /no links/],
    ['too long known_for', (d) => (d.categories[0].purposes[0].brands[0].known_for = 'x'.repeat(91)), /known_for/],
    ['brakes as DIY', (d) => (d.categories[0].fitting = 'diy'), /mechanic/],
    ['purpose fuel outside category', (d) => (d.categories.find((c: any) => c.id === 'glow_plugs').purposes[0].fuels = ['gas']), /outside/],
    ['not marked AI-drafted', (d) => delete d._meta.ai_drafted, /ai_drafted/],
  ])('%s', (_name, breakIt, expected) => {
    const d = clone();
    breakIt(d);
    expect(validateParts(d).join('\n')).toMatch(expected);
  });

  it('banned words match whole words only', () => {
    expect(BANNED_PART_WORDS.test('A garage is the safer choice.')).toBe(false);
    expect(BANNED_PART_WORDS.test('Safety part')).toBe(false);
    expect(BANNED_PART_WORDS.test('It is safe')).toBe(true);
  });
});
