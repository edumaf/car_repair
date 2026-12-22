import { readFileSync, readdirSync, statSync } from 'fs';
import path from 'path';

import { firstOpen } from './navigation';

describe('double taps', () => {
  it('opens a screen once for two quick taps, and again later', () => {
    expect(firstOpen('/check', 1000)).toBe(true);
    expect(firstOpen('/check', 1200)).toBe(false);
    expect(firstOpen('/check', 1800)).toBe(true);
  });

  it('two screens opened together (report, then inspection) are each opened once', () => {
    const report = { pathname: '/car/[id]', params: { id: 'a' } } as const;
    const inspect = { pathname: '/car/[id]/inspect', params: { id: 'a' } } as const;
    expect([firstOpen(report, 5000), firstOpen(inspect, 5001), firstOpen(report, 5200), firstOpen(inspect, 5201)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(firstOpen({ pathname: '/car/[id]', params: { id: 'b' } }, 5202)).toBe(true);
  });
});

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) && !/\.test\./.test(n) ? [p] : [];
  });

describe('app-wide rules', () => {
  const all = files(__dirname).map((f) => ({ f: path.relative(__dirname, f), src: readFileSync(f, 'utf8') }));

  it('screens open other screens through src/navigation.ts', () => {
    const bad = all.filter((x) => x.f !== 'navigation.ts' && /import \{[^}]*\brouter\b[^}]*\} from 'expo-router'/.test(x.src));
    expect(bad.map((x) => x.f)).toEqual([]);
  });

  it('alerts go through showAlert, so they are in the app’s language', () => {
    const bad = all.filter((x) => x.f !== path.join('design', 'alert.ts') && /\bAlert\.(alert|prompt)\(/.test(x.src));
    expect(bad.map((x) => x.f)).toEqual([]);
  });
});
