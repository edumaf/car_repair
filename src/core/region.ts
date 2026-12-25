// The user's region (CLAUDE.md scope change §6): decides units, which country data links to show, and whether
// repair-cost ranges are shown (only where we have price data: the US for now).
export type Region = 'us' | 'uk' | 'ro' | 'eu' | 'other';

export const REGIONS: { value: Region; label: string }[] = [
  { value: 'us', label: 'United States' },
  { value: 'uk', label: 'United Kingdom' },
  { value: 'ro', label: 'Romania' },
  { value: 'eu', label: 'Other Europe' },
  { value: 'other', label: 'Rest of world' },
];

const EU = new Set([
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'SK',
  'SI',
  'ES',
  'SE',
  'NO',
  'CH',
  'IS',
  'MD',
  'RS',
  'UA',
  'AL',
  'BA',
  'ME',
  'MK',
]);

/** "en-US" → us, "ro-RO" → ro, "de-DE" → eu … ; unknown → other. */
export function regionFromLocale(locale: string | undefined | null): Region {
  const country = (locale ?? '').split(/[-_]/)[1]?.toUpperCase();
  if (!country) return 'other';
  if (country === 'US' || country === 'PR') return 'us';
  if (country === 'GB' || country === 'UK') return 'uk';
  if (country === 'RO') return 'ro';
  return EU.has(country) ? 'eu' : 'other';
}

function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

const countryOf = (locale: string | undefined | null) => (locale ?? '').split(/[-_]/)[1]?.toUpperCase();
const phoneLocale = deviceLocale();

let region: Region = regionFromLocale(phoneLocale);
const listeners = new Set<(r: Region) => void>();

export const getRegion = (): Region => region;
export function setRegion(next: Region): void {
  if (next === region) return;
  region = next;
  listeners.forEach((l) => l(region));
}
export function onRegionChange(l: (r: Region) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Repair-cost ranges are US prices; only show them where they apply. */
export const showRepairCosts = (r: Region = region): boolean => r === 'us';
export const defaultMileageUnit = (r: Region = region): 'mi' | 'km' => (r === 'us' || r === 'uk' ? 'mi' : 'km');

/** Official vehicle-history pages the user can open for their country (no data is pulled into the app). */
export function historyLinks(r: Region = region): { label: string; url: string; note: string }[] {
  if (r === 'uk')
    return [
      {
        label: 'Check MOT history (GOV.UK)',
        url: 'https://www.gov.uk/check-mot-history',
        note: 'Free: past mileage readings and failed tests, by number plate.',
      },
    ];
  return [];
}

/** Currency of a region, for the part prices in our data (Romanian listings are usually in euros too). */
export function currencySymbol(r: Region = region): string {
  return { us: '$', uk: '£', ro: '€', eu: '€', other: '' }[r];
}

/** How a country writes thousands, where it isn't the way of its whole region. No-break: "35 000 zł" stays together. */
const GROUP_OF: readonly (readonly [RegExp, string])[] = [
  [/^(FR|LU|PL|CZ|SK|HU|SE|NO|FI|EE|LV|LT|UA|BG|KZ|RU|BY|UZ|ZA|MA|DZ|TN)$/, '\u00a0'],
  [/^(TR|BR|AR|CL|CO|UY|PY|VE|EC|ID|VN)$/, '.'],
  [/^(IE|MT)$/, ','],
  [/^(CH|LI)$/, '’'],
];

/** The thousands separator here: the phone's own country inside "Other Europe" and "Rest of world". */
const groupOf = (r: Region, locale: string | undefined): string =>
  (regionFromLocale(locale) === r ? GROUP_OF.find(([re]) => re.test(countryOf(locale) ?? ''))?.[1] : undefined) ??
  (r === 'ro' || r === 'eu' ? '.' : ',');

/** Thousands as people write them there: "118,000" in the US/UK, "118.000" in Romania and Germany, "118 000" in Poland. */
export function formatNumber(n: number, r: Region = region, locale: string | undefined = phoneLocale): string {
  const digits = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, groupOf(r, locale));
  return n < 0 ? `-${digits}` : digits;
}

/** "12/21/2026" in the US, "21.12.2026" in Romania and Europe, "21/12/2026" elsewhere. */
export function formatDate(when: number | string, r: Region = region): string {
  const at = new Date(when);
  const day = String(at.getDate()).padStart(2, '0');
  const month = String(at.getMonth() + 1).padStart(2, '0');
  const year = at.getFullYear();
  if (r === 'us') return `${month}/${day}/${year}`;
  return [day, month, year].join(r === 'ro' || r === 'eu' ? '.' : '/');
}

type Affix = { prefix?: string; suffix?: string };
const DOLLAR: Affix = { prefix: '$' };
/** What cars are priced in where it isn't the region's own currency (Poland is in "Other Europe", but not in euros). */
const COUNTRY_CURRENCY: Record<string, Affix> = {
  // The euro sign goes first in these.
  IE: { prefix: '€' },
  MT: { prefix: '€' },
  NL: { prefix: '€ ' },
  AT: { prefix: '€ ' },
  PL: { suffix: 'zł' },
  CZ: { suffix: 'Kč' },
  HU: { suffix: 'Ft' },
  SE: { suffix: 'kr' },
  NO: { suffix: 'kr' },
  DK: { suffix: 'kr' },
  IS: { suffix: 'kr' },
  CH: { prefix: 'CHF ' },
  UA: DOLLAR,
  AU: DOLLAR,
  NZ: DOLLAR,
  CA: DOLLAR,
  MX: DOLLAR,
  AR: DOLLAR,
  CL: DOLLAR,
  CO: DOLLAR,
  SG: DOLLAR,
  BR: { prefix: 'R$ ' },
  IN: { prefix: '₹' },
  PK: { prefix: 'Rs ' },
  LK: { prefix: 'Rs ' },
  BD: { prefix: '৳' },
  ZA: { prefix: 'R ' },
  NG: { prefix: '₦' },
  KE: { prefix: 'KSh ' },
  GH: { prefix: 'GH₵ ' },
  EG: { prefix: 'EGP ' },
  MA: { suffix: 'MAD' },
  JP: { prefix: '¥' },
  CN: { prefix: '¥' },
  KR: { prefix: '₩' },
  MY: { prefix: 'RM ' },
  TH: { prefix: '฿' },
  PH: { prefix: '₱' },
  ID: { prefix: 'Rp ' },
  VN: { suffix: '₫' },
  TR: { suffix: 'TL' },
  IL: { prefix: '₪' },
  AE: { prefix: 'AED ' },
  SA: { prefix: 'SAR ' },
  QA: { prefix: 'QAR ' },
  KW: { prefix: 'KWD ' },
  KZ: { suffix: '₸' },
  GE: { prefix: '$' },
};

/** Where the currency goes in a price field: before the number for $ and £, after it for € (like money() below). */
export function currencyAffix(r: Region = region, locale: string | undefined = phoneLocale): Affix {
  // The phone's own country, unless another region was picked in Settings.
  const local = regionFromLocale(locale) === r ? COUNTRY_CURRENCY[countryOf(locale) ?? ''] : undefined;
  if (local) return local;
  const sym = currencySymbol(r);
  if (!sym) return {};
  return sym === '€' ? { suffix: sym } : { prefix: sym };
}

/** The currency next to a price here, on its own ("$", "zł"). */
export const currencyShown = (r: Region = region): string => {
  const { prefix, suffix } = currencyAffix(r);
  return (prefix ?? suffix ?? '').trim();
};

/** Small amounts keep their cents ("85,50"); on the price of a car they'd only be noise. */
function amount(n: number, r: Region, locale: string | undefined, exact = false): string {
  const cents = Math.round(Math.abs(n) * 100);
  if ((cents >= 100_000 && !exact) || cents % 100 === 0 || Math.abs(cents - Math.abs(n) * 100) > 1e-6) return formatNumber(n, r, locale);
  const group = groupOf(r, locale);
  return `${n < 0 ? '-' : ''}${formatNumber(Math.floor(cents / 100), r, locale)}${group === ',' || group === '’' ? '.' : ','}${String(cents % 100).padStart(2, '0')}`;
}

/** "$15,900" / "£8,500" / "8.500 €" (Romania, Europe) / "8,500" (no symbol for "other"). */
export function money(n: number, r: Region = region, locale: string | undefined = phoneLocale): string {
  const { prefix = '', suffix } = currencyAffix(r, locale);
  return `${prefix}${amount(n, r, locale)}${suffix ? `\u00a0${suffix}` : ''}`;
}

/** With its cents, however big: a list of costs has to add up to its total. */
export function moneyExact(n: number, r: Region = region, locale: string | undefined = phoneLocale): string {
  const { prefix = '', suffix } = currencyAffix(r, locale);
  return `${prefix}${amount(Math.round(n * 100) / 100, r, locale, true)}${suffix ? `\u00a0${suffix}` : ''}`;
}

/** How many times bigger the numbers are in that country's money, roughly: only for the examples in empty fields. */
const DIGITS: Record<string, number> = Object.fromEntries(
  (
    'PL:4 CZ:25 HU:400 SE:11 NO:12 DK:7.5 IS:140 MX:20 CL:1000 CO:4000 BR:6 IN:90 PK:300 LK:300 BD:120 ZA:20 NG:1700 KE:140 ' +
    'GH:15 EG:50 MA:10 JP:150 CN:8 KR:1500 MY:5 TH:38 PH:60 ID:17000 VN:27000 TR:40 IL:4 AE:4 SA:4 QA:4 KW:0.3 KZ:550'
  )
    .split(' ')
    .map((x) => x.split(':'))
    .map(([country, times]) => [country, Number(times)]),
);
/** "e.g. 9.500" next to a € reads right; next to Ft or ₦ it would be the price of a lunch. Two digits are enough. */
export function exampleAmount(euros: number, r: Region = region, locale: string | undefined = phoneLocale): string {
  const times = regionFromLocale(locale) === r ? DIGITS[countryOf(locale) ?? ''] : undefined;
  if (!times) return formatNumber(euros, r, locale);
  return formatNumber(Number((euros * times).toPrecision(2)), r, locale);
}

/** A profit or a loss: "+1.230 €", "−$300". */
export const signedMoney = (n: number, r: Region = region): string =>
  `${Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : ''}${money(Math.abs(n), r)}`;

/** "$500–$1,400" / "7.900–8.750 €": the € is written once, at the end. */
export function moneyRange(low: number, high: number, r: Region = region): string {
  const { suffix } = currencyAffix(r);
  return suffix ? `${formatNumber(low, r)}–${money(high, r)}` : `${money(low, r)}–${money(high, r)}`;
}
