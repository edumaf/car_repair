// NHTSA names some cars its own way: a BMW 3 Series is a "328i", a Mini Hatch a "Cooper", a Super Duty an "F-250".
// This turns those names into the ones our model pages use, so a scanned VIN finds its page. Pure TS.
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

type Rule = [pattern: RegExp, names: string | string[]];

const SILVERADO = ['Silverado 1500', 'Silverado 2500HD', 'Silverado 3500', 'Silverado 3500HD'];
const SIERRA = ['Sierra 1500', 'Sierra 2500HD', 'Sierra 3500', 'Sierra 3500HD'];

// Patterns run on the normalized name ("328i", "coopercountryman"); $1 is what the brackets matched.
const RULES: Record<string, Rule[]> = {
  audi: [
    [/^s8/, 'A8'],
    [/^(?:sq|rsq)([578])/, 'Q$1'],
    [/^tt(?:s|rs)$/, 'TT'],
    [/^r?setrongt$/, 'e-tron GT'],
    [/^s?q6/, 'Q6 e-tron'],
    [/^(rs\d)/, '$1'],
    [/^q4/, 'Q4 e-tron'],
    [/^allroad/, ['A6 allroad', 'A4 allroad']],
  ],
  bmw: [
    [/^([35])\d\d.*gt$/, '$1 Series GT'],
    [/^m?([1-8])\d\d/, '$1 Series'],
    [/^activehybrid(\d)/, '$1 Series'],
    [/^(?:alpina)?b([5678])$/, '$1 Series'],
    [/alpinab([67])$/, '$1 Series'],
    [/^(m\d)[a-z]+$/, '$1'],
    [/^(x\d)m/, '$1'],
    [/^1m$/, '1 Series'],
  ],
  buick: [[/^allure/, 'LaCrosse']],
  chevrolet: [
    [/^silverado$/, SILVERADO],
    [/^silverado(?:ld|ltd)$/, 'Silverado 1500'],
    [/^silverado(2500)?hd$/, ['Silverado 2500HD', 'Silverado 3500HD']],
    [/^silverado2500/, 'Silverado 2500HD'],
    [/^silverado3500/, ['Silverado 3500', 'Silverado 3500HD']],
    [/^s10blazer/, 'Blazer'],
    [/^gmt400/, 'C/K'],
    [/^geoprizm/, 'Prizm'],
    [/^optra/, 'Lacetti'],
  ],
  chrysler: [
    [/^townandcountry/, 'Town & Country'],
    [/^300$/, '300M'],
    [/^300c$/, '300'],
  ],
  dodge: [
    [/^ram$/, ['Ram 1500', 'Ram 2500', 'Ram 3500']],
    [/^ram(?:van|wagon)/, 'Ram Van (B-Series)'],
  ],
  ford: [
    [/^f(250|350)$/, 'F-$1 Super Duty'],
    [/^f[45]50/, 'F-350 Super Duty'],
    [/^e450/, 'E-350'],
    [/^zx2/, 'Escort'],
  ],
  gmc: [
    [/^sierra$/, [...SIERRA, 'C/K']],
    [/^sierralimited$/, 'Sierra 1500'],
    [/^(?:jimmy|s15)utility$/, 'Jimmy'],
    [/^sierrahd$/, ['Sierra 2500HD', 'Sierra 3500HD']],
    [/^sierra2500/, 'Sierra 2500HD'],
    [/^sierra3500/, ['Sierra 3500', 'Sierra 3500HD']],
  ],
  honda: [[/^delsol/, 'CR-X del Sol']],
  infiniti: [
    [/^m\d\d/, ['M', 'Q70']],
    [/^q70l/, 'Q70'],
  ],
  isuzu: [[/^i\d\d0$/, 'i-Series']],
  jaguar: [[/^(?:vandenplas|xj[r68])/, 'XJ']],
  lincoln: [[/^mark$/, 'Mark VIII']],
  landrover: [[/^newrangerover/, 'Range Rover']],
  mazda: [
    [/^([2356])$/, 'Mazda$1'],
    [/^b\d{4}/, 'B-Series'],
  ],
  mercedesbenz: [
    [/^[3456]00$/, ['E-Class', 'S-Class']],
    [/^sls/, 'SLS AMG'],
    [/^ml/, 'M-Class'],
    [/^(eq[es])class(?:sedan)?$/, '$1'],
    [/^(eq[es])classsuv$/, '$1 SUV'],
    [/^esprinter/, 'Sprinter'],
    [/^([abcegrs])\d{2,3}/, '$1-Class'],
    [/^(cla|clk|cls|cl|gla|glb|glc|gle|glk|gls|gl|slk|slc|sl)\d{2,3}/, '$1'],
  ],
  mini: [
    [/^cooper(?:s|se|jcw)?$/, ['Cooper (Hatch)', 'Cooper Convertible']],
    [/^(?:cooper)?hardtop/, 'Cooper (Hatch)'],
    [/^(?:cooper)?s?(clubman|countryman|paceman|coupe|roadster)/, '$1'],
    [/^convertible/, 'Cooper Convertible'],
  ],
  mitsubishi: [[/^rvr/, 'Outlander Sport']],
  nissan: [
    [/^pickup$/, 'Pickup (Hardbody)'],
    [/^nissanz$/, 'Z'],
    [/^nx$/, '100NX'],
  ],
  oldsmobile: [
    [/^(?:eightyeight|lss)/, '88'],
    [/^(?:ninetyeight|regency)/, '98'],
  ],
  porsche: [[/^718spyder/, '718 Boxster']],
  ram: [[/^[45]\d00$/, '3500']],
  saturn: [
    [/^s[clw]\d?$/, 'S-Series'],
    [/^l[sw]?\d{0,3}$/, 'L-Series'],
  ],
  smart: [[/^(?:smart|eqfortwo)$/, 'Fortwo']],
  subaru: [
    [/^b9tribeca/, 'Tribeca'],
    [/^xvcrosstrek/, 'Crosstrek'],
  ],
  volkswagen: [
    [/^(?:gti|r32)/, 'Golf'],
    [/^gli/, 'Jetta'],
    [/^newbeetle/, 'Beetle'],
  ],
  volvo: [[/^([sv]\d\d)cc/, '$1']],
};

/** Our names for a car NHTSA (or the user) calls something else, as normalized keys; empty when there's no rule. */
export function otherNamesFor(make: string, model: string): string[] {
  const md = norm(model);
  for (const [pattern, to] of RULES[norm(make)] ?? []) {
    const m = md.match(pattern);
    if (m) return (Array.isArray(to) ? to : [to]).map((x) => norm(x.replace('$1', m[1] ?? '')));
  }
  // "V60 Cross Country", "A8 L", "MX-5 Miata": the first word is the model.
  const first = model.trim().split(/\s+/)[0];
  return first && norm(first) !== md ? [norm(first)] : [];
}
