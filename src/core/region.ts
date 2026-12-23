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

let region: Region = regionFromLocale(deviceLocale());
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

/** Thousands separator as people write it there: "118,000" in the US/UK, "118.000" in Romania and Europe. */
export function formatNumber(n: number, r: Region = region): string {
  const sep = r === 'ro' || r === 'eu' ? '.' : ',';
  const digits = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, sep);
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
const countryOf = (locale: string | undefined | null) => (locale ?? '').split(/[-_]/)[1]?.toUpperCase();
const phoneLocale = deviceLocale();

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

/** "$15,900" / "£8,500" / "8.500 €" (Romania, Europe) / "8,500" (no symbol for "other"). */
export function money(n: number, r: Region = region): string {
  const { prefix = '', suffix } = currencyAffix(r);
  return `${prefix}${formatNumber(n, r)}${suffix ? ` ${suffix}` : ''}`;
}

/** A profit or a loss: "+1.230 €", "−$300". */
export const signedMoney = (n: number, r: Region = region): string =>
  `${Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : ''}${money(Math.abs(n), r)}`;

/** "$500–$1,400" / "7.900–8.750 €": the € is written once, at the end. */
export function moneyRange(low: number, high: number, r: Region = region): string {
  const { suffix } = currencyAffix(r);
  return suffix ? `${formatNumber(low, r)}–${money(high, r)}` : `${money(low, r)}–${money(high, r)}`;
}
