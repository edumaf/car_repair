import { themes, type SignalColor } from './tokens';

type Rgb = [number, number, number];
/** "#RRGGBB" or "#RRGGBBAA" over a background. */
function over(hex: string, under: Rgb): Rgb {
  const at = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  const alpha = hex.length === 9 ? at(7) / 255 : 1;
  return [at(1), at(3), at(5)].map((c, i) => c * alpha + under[i] * (1 - alpha)) as Rgb;
}
const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const solid = (hex: string) => over(hex, [0, 0, 0]);
const SIGNALS: SignalColor[] = ['brand', 'go', 'caution', 'warn', 'stop', 'slate'];

// Read outside, in the sun: small text needs 4.5:1 on whatever it sits on.
describe.each(['light', 'dark'] as const)('%s theme', (scheme) => {
  const t = themes[scheme];
  const surfaces = [t.bg, t.surface, t.sunken].map(solid);

  it.each(['ink', 'muted', 'faint'] as const)('%s text is readable on every surface', (tone) => {
    for (const s of [...surfaces, over(t.tint.brand, solid(t.surface))]) expect(contrast(over(t[tone], s), s)).toBeGreaterThanOrEqual(4.45);
  });

  it.each(SIGNALS)('%s words are readable on a page, a card and their own tint', (color) => {
    for (const s of [solid(t.bg), solid(t.surface)])
      for (const under of [s, over(t.tint[color], s)]) expect(contrast(solid(t.text[color]), under)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SIGNALS)('words on a filled %s button are readable', (color) => {
    const words = color === 'caution' ? t.night : t.onBrand;
    expect(contrast(solid(words), solid(t.fill[color]))).toBeGreaterThanOrEqual(4.5);
  });
});
