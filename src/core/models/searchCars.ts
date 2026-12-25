// Finds a car the way people type it: "golf 5 1.9 tdi", "bmw 320d", "octavia rs combi", "wolkswagen pasat b6".
// Every word has to mean something (a name, a generation, a year, an engine, a trim or body word); when nothing fits,
// unknown words are let go, then small typing mistakes are forgiven.
import type { Engine } from '../data/knowledgeSchema';
import { listAllMakes, modelGroupsForMake, modelKey, sizesIn, type ModelGroup } from './matchModels';

type Entry = ModelGroup['entries'][number];

/** "лада нива" is typed by plenty of people looking for a Lada: letter by letter, close enough for the search. */
const CYRILLIC: Record<string, string> = Object.fromEntries(
  (
    'а:a б:b в:v г:g ґ:g д:d е:e є:e ж:zh з:z и:i і:i к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh ' +
    'щ:sh ъ: ы:y ь: э:e ю:yu я:ya ђ:dj љ:lj њ:nj ћ:c џ:dz ј:j'
  )
    .split(' ')
    .map((x) => x.split(':') as [string, string]),
);
const plain = (x: string) =>
  x
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u0400-\u04ff]/g, (c) => CYRILLIC[c] ?? '');

/** How people shorten or say a make when it isn't the start of its name ("mercedes" and "alfa" already are). */
const MAKE_SHORT: Record<string, string> = {
  vw: 'volkswagen',
  chevy: 'chevrolet',
  merc: 'mercedes',
  mb: 'mercedes',
  bmv: 'bmw',
  bwm: 'bmw',
  beemer: 'bmw',
  bimmer: 'bmw',
  vaz: 'lada',
  jiguli: 'lada',
  zhiguli: 'lada',
};
/** Names people use for a car that aren't the ones on its boot lid. */
const NICKNAMES: readonly [RegExp, string][] = [
  [/\bmiata\b/g, 'mx-5'],
  [/\b(kafer|kaefer|broscuta|broasca|buburuza|coccinelle|maggiolino|maggiolone|escarabajo|vocho|fusca)\b/g, 'beetle'],
  [/^((?:mitsubishi )?)(?:lancer )?evo\b/g, '$1lancer evolution'],
  [/\b(bulli|bully)\b/g, 'transporter'],
  [/\bdeux chevaux\b/g, '2cv'],
  [/\b(landy|landrover)\b/g, 'land rover'],
  [/\brangerover\b/g, 'range rover'],
  [/\balfaromeo\b/g, 'alfa romeo'],
  [/\brollsroyce\b/g, 'rolls royce'],
  [/\bastonmartin\b/g, 'aston martin'],
  [/\bgelandewagen\b/g, 'g class'],
  [/\bml\b(?! ?\d)/g, 'm class'],
  // The make and the badge typed as one word: "bmw320d", "audia4".
  [/^(bmw|bwm|audi|vw|opel|kia|fiat|seat|skoda|volvo|honda|toyota|renault|peugeot|citroen)(?=\d|[a-z]\d)/g, '$1 '],
  // What owners call their Land Cruiser.
  [/\b(?:toyota )?lc ?(70|80|90|100|120|150|200|250|300)\b/g, 'toyota land cruiser j$1'],
  [/\bland cruiser (?:prado )?(80|90|100|120|150|200|250|300)\b/g, 'land cruiser j$1'],
  [/\bzoe r ?\d{2,3}\b/g, 'zoe'],
  [/\b(ls|gs|is|rx|gx|lx|es|nx|ct|rc) (\d{3}h?)\b/g, '$1$2'],
  // "300e", "250 td" of those years: the W124. (Today's 300 e is a hybrid.)
  [/\b(?:2[0-9]0|300|320|400|500) ?(?:e|d|te|td|ce)\b(?=.*\b(?:198[4-9]|199[0-5])\b)/g, 'w124'],
  [/\bw124 (?:2[0-9]0|300|320|400|500) ?(?:e|d|te|td|ce)\b/g, 'w124'],
  // The same car under the name of another country.
  [/\b(?:fiat )?egea\b/g, 'fiat tipo'],
  [/\b(?:toyota )?aristo\b/g, 'lexus gs'],
  [/\b(?:mitsubishi )?rvr\b/g, 'mitsubishi asx'],
  [/\b(?:hyundai )?solaris\b/g, 'hyundai accent'],
  [/\b(?:dacia )?papuc\b/g, 'dacia pick-up'],
  [/\bgaz[- ]?(?:24|31\d*)\b/g, 'gaz volga'],
  // A version that isn't on our lists by its own name.
  [/\b(?:toyota )?(?:corolla )?ae ?86\b/g, 'toyota corolla'],
  [/\bsupra mk ?4\b/g, 'supra a80'],
  [/\b(x[3-6]) ?m\b/g, '$1'],
  [/\b(?:rs ?q|sq)(\d)\b/g, 'q$1'],
  [/\bxj ?(?:6|8|12|r)\b/g, 'xj'],
  [/\b190 ?[ed]\b/g, '190'],
  [/\b(?:911 )?(?:carrera|gt[23])(?: ?(?:4s|4|s))?\b/g, '911'],
  [/\b([sv][4-9]0) cross country\b/g, '$1'],
  // "bmw e 90", "mercedes w 204": the letter belongs to the number.
  [/\b([efgw]) (\d{2,3})\b/g, '$1$2'],
  [/\b911 turbo s\b/g, '911 turbo'],
  [/\b(20[5-9]|30[5-8]|megane|micra) ?cc\b/g, '$1'],
  [/\b508 rxh\b/g, '508'],
  [/\b(one|cooper) d\b/g, '$1 diesel'],
  [/\bcooper sd\b/g, 'cooper s diesel'],
  [/\bg-tec\b/g, 'gtec'],
  [/\bdelta integrale\b/g, 'lancia delta'],
];
/** Mercedes badges, also with a space: "e 220 d", "ml 270 cdi", "s 500" (never a number plate). */
const MERC_BADGE = /\b(ml|gl[abces]?|cl[aks]?|slk?|[abces]) ?(\d{3})(?: ?(de|d|e|cdi|bluetec))?\b/g;
/** A version people type alone, and the cars that had it, from which year. Next to a car's name it's only a detail. */
const VERSIONS: readonly [RegExp, number, readonly string[]][] = [
  [/\b(?:srt )?hellcat(?: redeye)?\b/, 2015, ['dodge challenger', 'dodge charger', 'dodge durango']],
  [/\bscat ?pack\b/, 2015, ['dodge challenger', 'dodge charger']],
  [/\bdemon\b/, 2018, ['dodge challenger']],
  [/\btrackhawk\b/, 2018, ['jeep grand cherokee']],
  [/\braptor\b/, 2010, ['ford f-150', 'ford ranger', 'ford bronco']],
  [/\bshelby(?: gt ?\d+)?\b/, 2007, ['ford mustang']],
  [/\bsti\b/, 2001, ['subaru wrx', 'subaru impreza']],
  [/\b(?:vxr|opc)\b/, 1999, ['opel corsa', 'opel astra', 'opel insignia', 'opel zafira', 'opel meriva']],
  [/\brenaultsport\b/, 1999, ['renault clio', 'renault megane', 'renault twingo']],
  [/\ba ?(?:35|45)(?: ?s)?(?: amg)?\b/, 2013, ['mercedes a class']],
  [/\bc ?(?:43|63)(?: ?s)?(?: amg)?\b/, 2008, ['mercedes c class']],
  [/\be ?(?:55|63)(?: ?s)?(?: amg)?\b/, 2002, ['mercedes e class']],
  [/\bg ?63(?: amg)?\b/, 2012, ['mercedes g class']],
  [/\bs ?(?:63|65)(?: amg)?\b/, 2002, ['mercedes s class']],
  [/\bcla ?(?:35|45)(?: ?s)?(?: amg)?\b/, 2013, ['mercedes cla']],
  [/\bgla ?(?:35|45)(?: ?s)?(?: amg)?\b/, 2014, ['mercedes gla']],
  [/\bglc ?(?:43|63)(?: ?s)?(?: amg)?\b/, 2016, ['mercedes glc']],
  [/\bgle ?(?:43|53|63)(?: ?s)?(?: amg)?\b/, 2015, ['mercedes gle']],
];
/** Romanian model words, and generations written in Roman numerals ("golf iv"; "v" and "i" are left alone: Variant, i30). */
const SAME: Record<string, string> = {
  seria: 'series',
  clasa: 'class',
  klasse: 'class',
  klass: 'class',
  ii: '2',
  iii: '3',
  iv: '4',
  vi: '6',
  vii: '7',
  viii: '8',
};

/** Trims, bodies, gearboxes and other words from an ad that don't tell which car it is. They never rule a car out. */
const DETAIL_WORDS = new Set(
  (
    'rs gti gtd gtc fr si st ss gt opc amg jcw line sline rline nline xline mline m sport style ambition ambiente ' +
    'elegance elegant laurin comfort comfortline highline trendline titanium trend ghia zetec sel se le lx ex sx ' +
    'limited platinum premium luxury business executive cosmo enjoy edition editie full options ' +
    'xl xlt stx lariat raptor ltz lt slt laramie sr5 trd exl touring laureate prestige avantgarde classic exclusive dynamic dynamique privilege expression initiale bose ' +
    'combi kombi break variant estate avant touring caravan wagon sw sedan berlina limuzina limousine hatchback hatch ' +
    'coupe cabrio cabriolet convertible saloon van duba suv pickup truck usi locuri doors door seats ' +
    'quattro 4x4 4wd awd 2wd fwd rwd 4motion xdrive sdrive 4matic allgrip haldex ' +
    'gte vxr vrs raptor nismo integrale cosworth trackhawk hellcat gta qv veloce ' +
    'automat automata automatic manual manuala dsg stronic tiptronic cvt steptronic ' +
    'an anul din cu si facelift lci masina car second hand sh km cai cp hp ps kw bhp euro unic proprietar de vanzare'
  ).split(' '),
);
/** Words that name an engine. They put the generations that had it first. */
const ENGINE_WORDS =
  /^(tdi|sdi|tsi|etsi|tfsi|fsi|hdi|bluehdi|dci|dti|cdti|dtec|crdi|tdci|tddi|cdi|bluetec|d4d|jtd|jtdm|multijet|mjet|mpi|gdi|tgdi|vvti|vtec|ivtec|tce|sce|ecoboost|ecoblue|puretech|thp|skyactiv|gtec|tgi|ecofuel|turbo|tb|td|tds|v6|v8|r6|vr6|16v|8v)$/;
const FUEL_WORDS: Record<string, Engine['fuel']> = {
  diesel: 'diesel',
  motorina: 'diesel',
  petrol: 'gas',
  gas: 'gas',
  gasoline: 'gas',
  benzina: 'gas',
  benzin: 'gas',
  hybrid: 'hybrid',
  hibrid: 'hybrid',
  phev: 'hybrid',
  plugin: 'hybrid',
  electric: 'ev',
  electrica: 'ev',
  ev: 'ev',
};
const ANY_WORD = /^(gpl|lpg|cng|gnv)$/;
/** An engine's badge: "320d", "c220", "e350cdi", "ml320", "118". */
const BADGE = /^([a-z]{0,3})(\d{3})(cdi|bluetec|[a-z]{0,2})$/;

/** What was typed, word by word: sizes stay whole ("1,9tdi" → 1.9, tdi), Romanian and Roman-numeral words are read. */
function wordsOf(query: string): string[] {
  return (
    NICKNAMES.reduce((text, [said, name]) => text.replace(said, name), plain(query).trim())
      .replace(MERC_BADGE, '$1$2$3')
      // "euro 6" is the emissions class: "golf 5 euro 4" isn't a Golf 4.
      .replace(/\beuro ?[1-7](?:d-temp|[a-d])?\b/g, ' ')
      // "masina cu gaz" runs on LPG; GAZ is also a make.
      .replace(/\b(cu|pe)( instalatie)?( de)? gaz\b/g, 'gpl')
      // "7 locuri", "5 doors": how many, not a model called 7 or 5.
      .replace(/\b\d\s*-?\s*(locuri|usi|portiere|doors?|dr|seats?|seaters?)\b/g, ' ')
      // The exclamation mark belongs to the up!, not to "golf!!!".
      .replace(/!+/g, (_, i: number, all: string) => (/\bup$/.test(all.slice(0, i)) ? '!' : ' '))
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/(\d\.\d)(?=[a-z])/g, '$1 ')
      // "2.0 d", "320 d": the letter belongs to the engine, it isn't a word of its own.
      .replace(/(\d\.\d) d\b/g, '$1 diesel')
      .replace(/\b(\d{3}) ([dei])\b/g, '$1$2')
      .replace(/\b([a-z])[-\s]?line\b/g, '$1line')
      .replace(/\bex[-\s]l\b/g, 'exl')
      .replace(/\bplug[-\s]in\b/g, 'plugin')
      .replace(/\bs[-\s]tronic\b/g, 'stronic')
      .replace(/\bd-4d\b/g, 'd4d')
      .split(/[^a-z0-9+!.]+/)
      .map((w) => (/^\d\.\d$/.test(w) ? w : w.replace(/\./g, '')))
      .filter(Boolean)
      .map((w) => SAME[w] ?? w)
  );
}

interface Searchable {
  /** The model name as a key ("3series"). */
  key: string;
  /** Words of the model name, then of the generation ("3", "series" · "e90", "e91"). */
  name: string[];
  generation: string[];
  /** Everything a typed word can stand for: name and generation, "Mk6" as "6" too. */
  own: string[];
  /** Its generations are counted: "2nd gen". */
  numbered: boolean;
  engines: {
    fuel: Engine['fuel'];
    sizes: Set<number>;
    words: Set<string>;
    badges: { pre: string; from: number; to: number; end: string }[];
  }[];
}

const badgesIn = (s: string): Searchable['engines'][number]['badges'] =>
  // "C180-C300", "316d-320d", "320i/328i", "C 200/C 220 CDI"
  [...s.matchAll(/\b([a-z]{0,3}) ?(\d{3})([a-z]{0,2})(?: ?[-–] ?([a-z]{0,3}) ?(\d{3})([a-z]{0,2}))?\b/g)].map((m) => ({
    pre: m[1] ?? '',
    from: Number(m[2]),
    to: Number(m[5] ?? m[2]),
    end: m[6] ?? m[3] ?? '',
  }));

/** "Mk6" and "6th gen" are both typed as "6". */
const mkNumber = (word: string): string[] => (/^mk(\d+)$/.exec(word) ?? /^(\d+)(?:st|nd|rd|th)$/.exec(word))?.slice(1) ?? [];

const BMW_BADGES = [16, 18, 20, 23, 25, 28, 30, 35, 40, 45, 50];

/** Worked out once per car: the search runs over every car at each letter typed. */
const known = new WeakMap<Entry, Searchable>();
function searchableOf(e: Entry): Searchable {
  const done = known.get(e);
  if (done) return done;
  const split = (s: string) =>
    plain(s)
      .split(/[^a-z0-9+!]+/)
      .filter(Boolean);
  const name = e.kind === 'page' ? e.model.model : e.name.name;
  const generation = split(e.kind === 'page' ? e.model.generation : '');
  generation.push(...generation.flatMap(mkNumber));
  const list =
    e.kind === 'page' ? e.model.engines.map((x) => [x.name, x.fuel] as const) : e.name.engines.map((x) => [x.name, x.fuel] as const);
  const engines = list.map(([text, fuel]) => {
    // Without the power: "(184-204 hp)" would read as badges.
    const s = plain(text)
      .replace(/[\d-]+ ?hp/g, '')
      .replace(/d-4d/g, 'd4d');
    // Bare numbers and letters say nothing ("1.6" isn't a 6, "C 300 e" isn't an E-Class); a Cooper S is an S.
    const words = split(s).filter((x) => (x.length > 1 && !/^\d+$/.test(x)) || (x === 's' && /cooper s\b/.test(s)));
    // A BMW "xDrive30d" is typed as "30d", and so is a "16d-40d".
    for (const [, a, x, b, y] of s.matchAll(/(?:[xs]drive|\b)(\d\d)([a-z]?)(?:-(\d\d)([a-z]))?\b/g))
      words.push(...(b ? BMW_BADGES.filter((n) => n >= Number(a) && n <= Number(b)).map((n) => `${n}${y}`) : x ? [`${a}${x}`] : []));
    return { fuel, sizes: new Set(sizesIn(s)), words: new Set(words), badges: badgesIn(s) };
  });
  const words = split(name);
  const own = [...words, ...words.flatMap(mkNumber), ...generation];
  const numbered = generation.some((x) => /^\d+(?:st|nd|rd|th)$/.test(x));
  const out = { key: modelKey(name), name: words, generation, own, numbered, engines };
  known.set(e, out);
  return out;
}

/** Does this engine fit the word? "1.9", "tdi", "diesel", "320d". */
function engineHas(engine: Searchable['engines'][number], word: string, model: Searchable, makeTyped: boolean): boolean {
  if (/^\d\.\d$/.test(word)) return engine.sizes.has(Math.round(Number(word) * 10));
  if (FUEL_WORDS[word]) return engine.fuel === FUEL_WORDS[word];
  const badge = BADGE.exec(word);
  if (badge) {
    const [, pre, number, end] = badge;
    const n = Number(number);
    return engine.badges.some((b) => {
      if (n < b.from || n > b.to) return false;
      // "C180-C300" covers the C 220, not 204 or 211: those are the W204 and the W211.
      if (n > b.from && n < b.to && (n % 100 < 10 ? n % 100 > 0 : !/[0568]$/.test(number) && n % 100 !== 23)) return false;
      if (pre ? pre !== b.pre && pre !== model.name[0] : b.pre && !makeTyped) return false; // "320d" is a BMW, "c220" a Mercedes
      if (!end || end === b.end) return true;
      return /^(d|cdi|td|tds|bl)/.test(end)
        ? engine.fuel === 'diesel'
        : end === 'e'
          ? engine.fuel === 'hybrid'
          : /^i/.test(end) && engine.fuel === 'gas';
    });
  }
  return engine.words.has(word) || (word.length > 2 && [...engine.words].some((x) => x.startsWith(word)));
}

/** Letters to change, add, drop or swap to get from one word to the other, up to `max`. */
function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}
/** "wolkswagen", "corola", "scoda": one slip in a short word, two in a long one; also while it's still being typed. */
const isNearly = (typed: string, real: string): boolean => {
  if (typed.length < 4 || real.length < 4 || /\d/.test(typed)) return false;
  const max = typed.length >= 7 ? 2 : 1;
  return (
    typos(typed, real, max) <= max || (typed.length >= 5 && typed.length < real.length && typos(typed, real.slice(0, typed.length), 1) <= 1)
  );
};

/** The same names come back in many cars: each pair of words is compared once per search. */
const compared = new Map<string, boolean>();
const nearly = (typed: string, real: string): boolean => {
  if (typed.length < 4 || real.length < 4) return false;
  const key = `${typed}|${real}`;
  let hit = compared.get(key);
  if (hit === undefined) {
    if (compared.size > 20_000) compared.clear();
    compared.set(key, (hit = isNearly(typed, real)));
  }
  return hit;
};

/** Best first: the most words found, then the exact name, then cars we have a page for. */
const byFit = (a: { hit: Hit }, b: { hit: Hit }) =>
  b.hit.found - a.hit.found || a.hit.rank - b.hit.rank || b.hit.named - a.hit.named || Number(b.hit.page) - Number(a.hit.page);

type Mode = 'strict' | 'loose' | 'typos';
interface Hit {
  /** Words that meant nothing for this car (loose search only). */
  unknown: number;
  /** Words found in its name, and engine words that fit one of its engines. */
  found: number;
  named: number;
  /** 0 the exact model name, 1 a name that starts like it, 2 anything else. */
  rank: number;
  /** It has its own page, not only a name on the list. */
  page: boolean;
}

/** A word that can point to a car without being the start of its name: "w209", "golf4", "320d". */
const isCode = (w: string) => /^[acsw]\d{3}$/.test(w) || /^[a-z]{3,}[a-z]?\d{1,3}$/.test(w) || (BADGE.test(w) && /[a-z]/.test(w));

/**
 * A quick look before the full one: without any word of its name a car can't fit, and that's nearly all of them at
 * each letter typed. (Not when the make is known: then an engine or a year is enough.)
 */
const canFit = (car: Searchable, words: readonly string[], codes: boolean, joined: string, mode: Mode): boolean =>
  codes ||
  car.key.startsWith(joined) ||
  words.some((w) => w === car.key || car.own.some((x) => x.startsWith(w) || (mode === 'typos' && nearly(w, x))));

/** How well a car fits the words, or null when it doesn't. `makeTyped`: the make is known, so an engine alone is enough. */
function fit(e: Entry, typed: readonly string[], makeTyped: boolean, mode: Mode, thisYear: number): Hit | null {
  const known = searchableOf(e);
  // The Mazda6 is just a "6" once the make was typed.
  const short = (x: string) => (makeTyped ? x.replace(/^(mazda|mg|ds)(?=\d)/, '') : x);
  const car = { ...known, key: short(known.key), name: known.name.map(short) };
  const words = typed.map(short);
  const [from, to] = e.kind === 'page' ? e.model.years : e.name.years;
  const free = [
    ...car.name.map((x) => ({ x, name: true })),
    // "Mk6" is found by "6" too, also when it's part of the name ("Golf Mk1").
    ...car.name.flatMap((x) => mkNumber(x).map((n) => ({ x: n, name: true }))),
    ...car.generation.map((x) => ({ x, name: false })),
  ];
  const named: string[] = [];
  const page = e.kind === 'page';
  /** Every name word was typed whole: "cr v" is a CR-V before it's the start of "Crown Victoria". */
  let whole = true;
  let strong = false;
  let years = 0;
  const engineWords: string[] = [];
  let unknown = 0;

  // Each word takes a word of its own ("clasa c" isn't the A-Class because "class" starts with a c): exact ones first.
  const take = (w: string, test: (x: string) => boolean): boolean => {
    const i = free.findIndex((f) => test(f.x));
    if (i < 0) return false;
    if (free[i].name) named.push(w);
    // "Mk6" is listed as "6" too: one word uses both up.
    const { x } = free[i];
    free.splice(i, 1);
    const twin = free.findIndex((f) => mkNumber(f.x)[0] === x || mkNumber(x)[0] === f.x);
    if (twin >= 0) free.splice(twin, 1);
    strong = true;
    return true;
  };

  // The name typed as one word, or with its own dashes: "cclass", "f150", "cx5", "3series 320d".
  const rest: string[] = [];
  const joined = words.join('').replace(/\./g, '');
  if (joined && car.key.startsWith(joined))
    return { unknown: 0, found: words.length, named: words.length, rank: car.key === joined ? 0 : 1, page };
  for (const w of words) {
    if (take(w, (x) => x === w)) continue;
    // A CLK "W209" is a C209, a C-Class "S204" estate a W204 (but a "C220" is an engine, not the W220).
    if (/^(w\d{3}|[acs]\d\d[1-9]|s210)$/.test(w) && take(w, (x) => /^[wacrsv]\d{3}$/.test(x) && x.slice(1) === w.slice(1))) continue;
    // "mazda 6 gh": the make is known, so a 6 alone is the model.
    if (w === car.key && (makeTyped || w.length > 2)) {
      named.push(w);
      strong = true;
      continue;
    }
    rest.push(w);
  }
  const last = words[words.length - 1];
  for (const w of rest.sort((a, b) => b.length - a.length)) {
    if (/^(19|20)\d\d$/.test(w)) {
      if (Number(w) < from || Number(w) > (to ?? thisYear)) return null;
      years++;
      continue;
    }
    // One letter is the start of a word only while it's being typed ("golf v…").
    // "octavia 1" is the 1st generation, not the start of the second one's code ("1Z").
    const starts = (x: string) => x.startsWith(w) && !(/^\d$/.test(w) && car.numbered && /^\d[a-z]$/.test(x));
    if (!/^\d\.\d$/.test(w) && (w.length > 1 || w === last || /\d/.test(w)) && take(w, starts)) {
      whole = false;
      continue;
    }
    // "golf4", "astra2", "passatb6"
    const glued = [/^([a-z]{3,})(\d{1,3})$/, /^([a-z]{3,})([a-z]\d{1,3})$/]
      .map((re) => re.exec(w))
      .find((g) => g && free.some((f) => f.x === g[1]) && free.some((f) => f.x.startsWith(g[2])));
    if (glued) {
      take(glued[1], (x) => x === glued[1]);
      take(glued[2], (x) => x.startsWith(glued[2]));
      continue;
    }
    if (car.engines.some((x) => engineHas(x, w, car, makeTyped))) {
      engineWords.push(w);
      continue;
    }
    if (/^\d\.\d$/.test(w) || ENGINE_WORDS.test(w) || FUEL_WORDS[w] || ANY_WORD.test(w) || DETAIL_WORDS.has(w)) continue;
    // "smart 451", "mercedes 204": the number of a C451, a W204.
    if (makeTyped && /^\d{3}$/.test(w) && take(w, (x) => /^[a-z]{1,2}\d{3}$/.test(x) && x.endsWith(w))) continue;
    // "is220", "ml270": the model's own letters with an engine we don't list.
    const badge = BADGE.exec(w);
    if (mode !== 'strict' && badge?.[1] && badge[1] === car.name[0] && take(badge[1], (x) => x === badge[1])) continue;
    if (mode === 'typos' && take(w, (x) => nearly(w, x))) continue;
    if (mode === 'strict') return null;
    unknown++;
  }
  // The words have to fit one engine together: a 1.9 and a TDI, not a 1.9 petrol and another TDI.
  const engine = Math.max(0, ...car.engines.map((x) => engineWords.filter((w) => engineHas(x, w, car, makeTyped)).length));
  const badgeAlone = engineWords.some((w) => BADGE.test(w) && /[a-z]/.test(w));
  if (!strong && !badgeAlone && !(makeTyped && (engine > 0 || years > 0))) return null;
  // When words were let go, what's left must be a real name: "golf", "cx5", "i30", not "a" or "7".
  const typedName = named.join('');
  const wholeName = makeTyped && typedName === car.key;
  if (unknown && !wholeName && !named.some((w) => /[a-z]{3}/.test(w) || (/[a-z]/.test(w) && /\d/.test(w)))) return null;
  const rank =
    typedName && car.key === typedName
      ? 0
      : whole && named.length === car.name.length
        ? 0
        : typedName && car.key.startsWith(typedName)
          ? 1
          : 2;
  return { unknown, found: named.length + engine, named: named.length, rank, page };
}

function fits<T extends { entry: Entry }>(
  cars: readonly T[],
  words: readonly string[],
  makeTyped: boolean,
  mode: Mode,
  thisYear: number,
): { c: T; hit: Hit }[] {
  const codes = makeTyped || words.some(isCode);
  const joined = words.join('').replace(/\./g, '');
  const out: { c: T; hit: Hit }[] = [];
  for (const c of cars) {
    if (!canFit(searchableOf(c.entry), words, codes, joined, mode)) continue;
    const hit = fit(c.entry, words, makeTyped, mode, thisYear);
    if (hit) out.push({ c, hit });
  }
  return out;
}

/** The best way of reading the words that finds something: exactly, then with typing slips, then without the unknown ones. */
function best<T extends { entry: Entry }>(
  cars: readonly T[],
  words: readonly string[],
  makeTyped: boolean,
  thisYear: number,
  modes: readonly Mode[] = ['strict', 'typos', 'loose'],
): T[] {
  for (const mode of modes) {
    const hits = fits(cars, words, makeTyped, mode, thisYear);
    if (!hits.length) continue;
    const least = Math.min(...hits.map((x) => x.hit.unknown));
    return hits
      .filter((x) => x.hit.unknown === least)
      .sort(byFit)
      .map((x) => x.c);
  }
  return [];
}

/** Finds a car within a make's list: "e36", "golf 6" (the Mk6, not every Golf sold in 2006), "w124", "320d 2010". */
export function searchGroups(groups: readonly ModelGroup[], query: string, thisYear: number = new Date().getFullYear()): Entry[] {
  const words = wordsOf(query);
  if (!words.length) return [];
  return best(
    groups.flatMap((g) => g.entries.map((entry) => ({ entry }))),
    words,
    true,
    thisYear,
  ).map((x) => x.entry);
}

let everyGroup: { make: string; words: string[]; cars: { make: string; entry: Entry }[] }[] | null = null;
const allMakes = () =>
  (everyGroup ??= listAllMakes().map((make) => ({
    make,
    words: plain(make)
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
    cars: modelGroupsForMake(make).flatMap((g) => g.entries.map((entry) => ({ make, entry }))),
  })));

const makeWords = (query: string) => wordsOf(query).map((w) => MAKE_SHORT[w] ?? w);

/** Makes as people type them ("vw", "mercedes benz", "rover", "wolkswagen"): names that start like it first. */
export function searchMakes(query: string, makes: readonly string[] = listAllMakes(), slips = true): string[] {
  if (!query.trim()) return [...makes];
  const words = makeWords(query);
  if (!words.length) return [];
  const typed = words.join(' ');
  const starts = (m: string) => plain(m).startsWith(typed);
  const own = (m: string) =>
    plain(m)
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const found = makes.filter((m) => words.every((w) => own(m).some((x) => x.startsWith(w))));
  const list =
    found.length || !slips ? found : makes.filter((m) => words.every((w) => own(m).some((x) => x.startsWith(w) || nearly(w, x))));
  return list.sort((a, b) => Number(starts(b)) - Number(starts(a)));
}

/** The same car sold under two names: only the one from this country is shown, unless the other was typed. */
const TWIN: Record<string, string> = { Opel: 'Vauxhall', Vauxhall: 'Opel' };

/**
 * The same search before a make is picked: "golf 6", "bmw 320d", "vw polo 2010". Words that are the make's name only
 * choose the make; the rest must match the model. A make alone finds nothing here (the list shows the make itself).
 */
export function searchAllMakes(
  query: string,
  limit = 30,
  uk = false,
  thisYear: number = new Date().getFullYear(),
  modes: readonly Mode[] = ['strict', 'typos', 'loose'],
): { make: string; entry: Entry }[] {
  const words = makeWords(query);
  if (words.join('').length < 2) return [];
  const all = allMakes();
  // Which makes were typed? "wolkswagen golf" counts too, when no make is spelled like that.
  const isMake = (w: string, m: { words: string[] }, slips: boolean) =>
    w.length > 1 && m.words.some((x) => x.startsWith(w) || (slips && nearly(w, x)));
  const inName = (w: string) => all.some((m) => m.cars.some((c) => searchableOf(c.entry).name.some((x) => x.startsWith(w))));
  const slip = modes.includes('typos') ? words.filter((w) => w.length > 3 && !all.some((m) => isMake(w, m, false)) && !inName(w)) : [];

  // 1. A make was typed: its own cars. 2. Otherwise every car. (A make word that is also a model, "mini", tries both.)
  const typed = all.flatMap((m) => {
    const rest = words.filter((w) => !isMake(w, m, slip.includes(w)));
    return rest.length && rest.length < words.length ? [{ m, rest }] : [];
  });
  const out: { make: string; entry: Entry }[] = [];
  const seen = new Set<Entry>();
  const push = (list: { make: string; entry: Entry }[]) => {
    for (const x of list) {
      if (seen.has(x.entry)) continue;
      seen.add(x.entry);
      out.push(x);
    }
  };
  // The make that takes the most words is the one meant ("land rover discovery", not Rover).
  const most = Math.min(...typed.map((x) => x.rest.length));
  for (const { m, rest } of typed) if (rest.length === most) push(best(m.cars, rest, true, thisYear, modes));
  const everywhere = all.flatMap((m) => m.cars);
  if (!out.length || most > 0) {
    const strict = fits(everywhere, words, false, 'strict', thisYear);
    if (strict.length || !out.length)
      push(strict.length ? strict.sort(byFit).map((x) => x.c) : typed.length ? [] : best(everywhere, words, false, thisYear, modes));
  }
  const home = uk ? 'Vauxhall' : 'Opel';
  const asked = (make: string) => words.some((w) => plain(make).startsWith(w));
  const twinShown = (x: { make: string; entry: Entry }) =>
    out.some((y) => y.make === TWIN[x.make] && searchableOf(y.entry).key === searchableOf(x.entry).key);
  return out.filter((x) => !TWIN[x.make] || x.make === home || asked(x.make) || !twinShown(x)).slice(0, limit);
}

/** Not a car we know, but we can tell what it is: a number plate, another kind of vehicle, or words that name no car. */
export type SearchHelp = 'plate' | 'other_vehicle' | 'words';

const PLATES = [
  /^[a-z]{2}\d{2} ?[a-z]{3}$/, // UK: AB12 CDE
  /^[a-z]\d{1,3} ?[a-z]{3}$/, // UK, older: P123 ABC
  /^[a-z]{1,2}[ -]?\d{2,3}[ -]?[a-z]{3}$/, // Romania: B 123 ABC, CJ 12 ABC
  /^[a-z]{2}[ -]?\d{3}[ -]?[a-z]{2}$/, // France, Italy: AB-123-CD
  /^[a-z]{1,3}[ -][a-z]{1,2} ?\d{3,4}$/, // Germany: M-AB 1234
];
const OTHER_VEHICLES = new RegExp(
  '\\b(motorbikes?|motorcycles?|motociclet[ae]|motoret[ae]|moto|moped|scooters?|scuter|atv|quad|enduro|vespa|piaggio|yamaha|kawasaki|' +
    'ducati|harley|davidson|ktm|aprilia|husqvarna|benelli|kymco|royal enfield|hayabusa|goldwing|gold wing|africa twin|cbr\\d*|gsxr?\\d*|yzf\\w*|' +
    'mt ?0[1379]|[rsfkg]\\d{3,4}(gs|rr|rt|xr)|scania|daf|kamaz|kenworth|peterbilt|freightliner|actros|atego|axor|stralis|tg[xsal]|lorry|lorries|' +
    'hgv|camion|camioane|tir|basculanta|semitrailer|trailers?|remorc[ai]|semiremorc[ai]|bus|buses|autobuz|autocar|tractors?|tractoare|deere|fendt|' +
    'massey|claas|kubota|new holland|combina|excavator|buldoexcavator|stivuitor|forklift|jcb|bobcat|caravans?|rulot[ae]|autorulot[ae]|' +
    'motorhomes?|campers?|campervans?|boats?|barca|jet ?ski|snowmobile|biciclet[ae]|bicycles?|bikes?|ebike|trotinet[ae])\\b',
);
/** Words of a wish, not of a name ("masina de familie", "cheap small car"). */
const WISH_WORDS = new Set(
  (
    'masina masini auto car cars vehicle vehicul autoturism family familie mica mic mare small big cheap ieftina ieftin buna bun best good ' +
    'fiabila fiabil reliable economica economic for pentru de a an the which care what ce first prima used sh second hand city oras new noua nou old ' +
    'veche vechi rulata rulate me mine i want vreau caut looking cumpar cumpara buy sell vand vanzare a the red rosie rosu alb alba negru neagra ' +
    'black white blue albastra gri grey gray sport sports break oferta deal ulez compliant wheelchair access accessible adapted disabled ' +
    'kei rhd lhd import imported importat japanese german germana japoneza americana american french franceza european learner student ' +
    'volan dreapta stanga mpv monovolum minivan crossover tax insurance range long roomy safe sigura'
  ).split(' '),
);
const saysNothing = (w: string) =>
  WISH_WORDS.has(w) || DETAIL_WORDS.has(w) || !!FUEL_WORDS[w] || ENGINE_WORDS.test(w) || ANY_WORD.test(w) || /^\d\.\d$/.test(w);

export function searchHelp(query: string): SearchHelp | null {
  const text = plain(query).trim().replace(/\s+/g, ' ');
  if (!text && !query.trim()) return null;
  const makeFirst = searchMakes(text.split(/[ -]/)[0] ?? '', undefined, false).length > 0 && (text.split(/[ -]/)[0] ?? '').length > 1;
  if (!makeFirst && PLATES.some((re) => re.test(text))) return 'plate';
  if (OTHER_VEHICLES.test(text.replace(/-/g, ' '))) return 'other_vehicle';
  return wordsOf(query).every(saysNothing) ? 'words' : null;
}

const MAX_SEARCH = 80;

export interface CarSearch {
  makes: string[];
  cars: { make: string; entry: Entry }[];
  help: SearchHelp | null;
}

/** "hellcat", "c63 amg", "corsa vxr": the cars that had this version, or the one typed next to it. */
function searchVersion(query: string, limit: number, uk: boolean, thisYear: number): CarSearch['cars'] {
  const text = plain(query).trim();
  const version = VERSIONS.find(([re]) => re.test(text));
  if (!version) return [];
  const [re, since, names] = version;
  const rest = text
    .replace(re, ' ')
    .replace(/\b(?:srt|amg)\b/g, ' ')
    .trim();
  const find = (q: string) =>
    searchAllMakes(q, limit, uk, thisYear, ['strict']).filter(({ entry }) => {
      const [, to] = entry.kind === 'page' ? entry.model.years : entry.name.years;
      return (to ?? thisYear) >= since && searchableOf(entry).name.every((w) => plain(q).includes(w));
    });
  // "bmw e63", "opc" next to a name: the words around it say which car. "e63 w211" says which E-Class.
  const words = rest.split(/\s+/).filter(Boolean);
  const codes = words.filter((w) => /^[a-z]{1,2}\d{2,3}$/.test(w));
  const others = words.filter((w) => !codes.includes(w)).join(' ');
  const make = searchMakes(others, undefined, false);
  if (others && !(make.length && names.some((n) => n.startsWith(plain(make[0]).slice(0, 4))))) return [];
  const own = names.flatMap((n) => find([uk ? n.replace(/^opel/, 'vauxhall') : n, ...codes].join(' ')));
  // The same letters can also be a car of its own (E63 is a BMW 6 Series too).
  const same = searchAllMakes(query, limit, uk, thisYear, ['strict']).filter(
    (x) => !rest && searchableOf(x.entry).generation.includes(text),
  );
  return [...own, ...same.filter((x) => !own.some((y) => y.entry === x.entry))].slice(0, limit);
}

/**
 * What the "which make?" box finds. What was typed exactly comes alone: "supra" is the Toyota, not also the make Cupra;
 * guesses (typing slips, words let go) only when nothing fits, and never for a motorbike or a number plate.
 */
export function searchCars(typed: string, limit = 30, uk = false, thisYear: number = new Date().getFullYear()): CarSearch {
  // Somebody pastes a whole ad: the car is in its first words, and a thousand words would freeze the phone.
  const query = typed.length > MAX_SEARCH ? typed.slice(0, MAX_SEARCH).replace(/\S*$/, '') : typed;
  if (!query.trim()) return { makes: listAllMakes(), cars: [], help: null };
  const version = searchVersion(query, limit, uk, thisYear);
  if (version.length) return { makes: [], cars: version, help: null };
  const makes = searchMakes(query, undefined, false);
  // "suv", "diesel": a wish, not a name, unless a car is called exactly that (Lada 4x4, Ford GT).
  const words = wordsOf(query);
  const wish = words.every(saysNothing);
  const cars = searchAllMakes(query, limit, uk, thisYear, ['strict']).filter((x) => !wish || searchableOf(x.entry).key === words.join(''));
  if (makes.length || cars.length) return { makes, cars, help: null };
  const help = searchHelp(query);
  if (help) return { makes: [], cars: [], help };
  // "yaris 2": the number of a generation we know by another name. Better every Yaris than a Carisma.
  // "demio 2012": from 2002 on Europe calls the Demio a Mazda2.
  const simpler = [query.replace(/(\S{3,}) \d$/, '$1'), plain(query).replace(/\b(?:mazda )?demio\b/, 'mazda2')].filter(
    (q) => q.trim() !== query.trim(),
  );
  for (const q of simpler) {
    const near = searchAllMakes(q, limit, uk, thisYear, ['strict']);
    if (near.length) return { makes: [], cars: near, help: null };
  }
  return { makes: searchMakes(query), cars: searchAllMakes(query, limit, uk, thisYear), help: null };
}

/** "My car isn't listed", after a search: the make, model and year as far as they can be told from what was typed. */
export function typedCar(query: string): { make: string; model: string; year: string } {
  const none = { make: '', model: '', year: '' };
  if (query.length > MAX_SEARCH) return none; // an ad, not a name
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  if (searchHelp(query)) return none;
  const year = /\b(19[5-9]\d|20[0-3]\d)\b/.exec(query)?.[1] ?? '';
  const words = query.replace(year, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!words.length) return { ...none, year };
  // The longest start that is a make ("land rover x"), else the first of several words.
  for (let n = Math.min(3, words.length); n > 0; n--) {
    const name = words.slice(0, n).join(' ');
    const make = listAllMakes().find((m) => plain(m).replace(/-/g, ' ') === plain(name).replace(/-/g, ' '));
    const short = n === 1 ? MAKE_SHORT[plain(name)] : undefined;
    const found = make ?? (short ? searchMakes(short, undefined, false)[0] : undefined);
    if (found) return { make: found, model: words.slice(n).map(cap).join(' '), year };
  }
  return words.length > 1 ? { make: cap(words[0]), model: words.slice(1).map(cap).join(' '), year } : { ...none, year };
}

/** A typed text short enough to repeat in a message. */
export const shorten = (text: string, max = 40): string => {
  const t = text.trim().replace(/\s+/g, ' ');
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
};
