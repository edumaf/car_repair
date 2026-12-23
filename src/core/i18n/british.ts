// English outside the US. The app's texts are written in American English (they're also the translation keys); in the
// UK and everywhere else they are shown with the words people use there: tyre, bonnet, boot, windscreen, and the
// papers a car has in that country instead of a US title. Pure TS.
import type { Region } from '../region';

/** The paper that says whose car it is. */
const PAPER = (region: Region) => (region === 'uk' ? 'V5C logbook' : 'registration document');

/** Whole texts that mean something only in the US. */
const WHOLE: Record<string, string | Partial<Record<Region | 'else', string>>> = {
  'Problems differ between them. Not sure? Choose Gas.': 'Problems differ between them. Not sure? Choose Petrol.',
  'This decides which checks you’ll see (for example, no oil checks on an electric car). Not sure? Choose Gas.':
    'This decides which checks you’ll see (for example, no oil checks on an electric car). Not sure? Choose Petrol.',
  'Be careful with titles from another state that were issued very recently.':
    'Be careful with papers from another country that were issued very recently.',
  'Branded titles mean the car was declared a total loss or had serious defects. Resale value, insurance and financing are all affected.': {
    uk: 'A write-off (Cat S or Cat N) means an insurer once declared the car a total loss. Resale value, insurance and finance are all affected.',
    else: 'A total-loss or rebuilt record means the car once had serious damage or defects. Resale value, insurance and financing are all affected.',
  },
  'Look at the title for brands like salvage, rebuilt, flood, lemon or junk.': {
    uk: 'Look for Cat S, Cat N, written off or salvage in the history check and the papers.',
    else: 'Look for words like total loss, salvage or rebuilt in the papers and the history check.',
  },
  'Title branded salvage/rebuilt/flood': 'Recorded as a write-off, rebuilt or flood-damaged',
  "No title ('it's coming in the mail')": "No papers ('they're coming in the post')",
  "Seller isn't on the title ('selling for a friend')": "Seller isn't in the papers ('selling for a friend')",
  "Title is clean and in the seller's name": "Papers are clean and in the seller's name",
  "Without a title in the seller's name you may not be able to register the car, and it could be stolen.":
    "Without papers in the seller's name you may not be able to register the car, and it could be stolen.",
  'Can I see the car in person and pay at a bank when we sign the title?': 'Can I see the car in person and pay when we sign the papers?',
  'Can we meet when you have the title in your name?': 'Can we meet when the papers are in your name?',
  'Check there’s no lien (money owed on the car).': 'Check there’s no finance still owed on the car.',
  'Lien listed without a payoff plan': 'Finance still owed, with no plan to pay it off',
  'Insert a penny upside down into the tread (US).': {
    uk: 'Put a 20p coin into the main tread grooves.',
    else: 'Use a tread gauge, or look at the wear bars in the tyre grooves.',
  },
  'If you can see all of Lincoln\'s head, tread is under 2/32": the tires are worn out.': {
    uk: 'If you can see the outer band of the coin, the tread may be under the legal 1.6 mm. Under 3 mm, tyres brake much worse in the wet.',
    else: 'If the tread is level with the wear bars (1.6 mm, the legal minimum), the tyres are worn out. Under 3 mm they brake much worse in the wet.',
  },
  'Surface rust is normal in snowy states; flaking or holes are not.':
    'Surface rust is normal where roads are salted in winter; flaking or holes are not.',
  'Was the car ever in water? Is that on the title?': 'Was the car ever in water? Is that in the papers?',
  'problems with the title': 'problems with the papers',
  'Removed emissions equipment is illegal on public roads in the US and can fail inspection.':
    'Removed emissions equipment is illegal on public roads and can fail the yearly inspection.',
  "Unlicensed dealers posing as private sellers ('curbstoners') often sell cars with hidden problems.":
    'Dealers posing as private sellers often sell cars with hidden problems.',
  'Title words spotted:': 'Words spotted in the papers:',
  'The listing has a serious warning sign (title, legal or structural).':
    'The listing has a serious warning sign (papers, legal or structural).',
  'The listing has {n} serious warning signs (title, legal or structural).':
    'The listing has {n} serious warning signs (papers, legal or structural).',
  "The contract or title may name someone other than the person you pay. If something is wrong later, it's hard to hold anyone responsible.":
    "The contract or the papers may name someone other than the person you pay. If something is wrong later, it's hard to hold anyone responsible.",
  'This app is for cars, vans and pickups. It doesn’t cover motorcycles, heavy trucks, tractors or trailers. For a camper, pick the van it’s built on.':
    'This app is for cars, vans and pickups. It doesn’t cover motorbikes, lorries, tractors or caravans. For a camper, pick the van it’s built on.',
  'Copy the ad’s description from Facebook Marketplace, Craigslist or a dealer site and paste it here.': {
    uk: 'Copy the ad’s description from Facebook Marketplace, Auto Trader or a dealer site and paste it here.',
    else: 'Copy the ad’s description from Facebook Marketplace, another ads site or a dealer’s page and paste it here.',
  },
  'If it isn’t, sort the papers first. Inherited it? Ask your state’s DMV what you need before you can sell it.': {
    uk: 'If it isn’t, sort the papers first. Inherited it? Tell DVLA, and ask them what you need before you can sell it.',
    else: 'If it isn’t, sort the papers first. Inherited it? Ask the registration office what you need before you can sell it.',
  },
  'Wrench, or “service”': 'Spanner, or “service”',
  'On some Fords and Chevrolets a wrench means an engine or gearbox fault':
    'On some Fords and Chevrolets a spanner means an engine or gearbox fault',
  'Look at the buyer’s driver’s license before the test drive, and go with them.':
    'Look at the buyer’s driving licence before the test drive, and go with them.',
};

/** American word → the one used elsewhere. First letter's case is kept. */
const WORDS: readonly (readonly [string, string])[] = [
  ['tires', 'tyres'],
  ['tire', 'tyre'],
  ['windshields', 'windscreens'],
  ['windshield', 'windscreen'],
  ['hood', 'bonnet'],
  ['trunk', 'boot'],
  ['fenders', 'wings'],
  ['fender', 'wing'],
  ['turn signals', 'indicators'],
  ['turn signal', 'indicator'],
  ['rocker panels', 'sills'],
  ['rocker panel', 'sill'],
  ['parking brake', 'handbrake'],
  ['flashlight', 'torch'],
  ['parking lot', 'car park'],
  ['highway speed', 'motorway speed'],
  ['colors', 'colours'],
  ['color', 'colour'],
  ['gray', 'grey'],
  ['curb', 'kerb'],
  ['neighbors', 'neighbours'],
  ['mold', 'mould'],
  ['aluminum', 'aluminium'],
  ['muffler', 'silencer'],
  ['gasoline', 'petrol'],
  ['license plates', 'number plates'],
  ['license plate', 'number plate'],
  ['fire department', 'fire service'],
  ['center', 'centre'],
  ['warped rotors', 'warped discs'],
  ['pads + rotors', 'pads + discs'],
];
const WORD = new RegExp(`\\b(${WORDS.map(([us]) => us.replace('+', '\\+')).join('|')})\\b`, 'gi');
const swap = new Map(WORDS);
const keepCase = (from: string, to: string) => (from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to);

const done = new Map<string, string>();
/** An English text as it's said in this region (the US text itself in the US). Variables in {braces} aren't touched. */
export function englishFor(text: string, region: Region): string {
  if (region === 'us') return text;
  const key = `${region}|${text}`;
  const known = done.get(key);
  if (known !== undefined) return known;
  const whole = WHOLE[text.trim()];
  const said = typeof whole === 'object' ? (whole[region] ?? whole.else) : whole;
  const out =
    said ??
    text
      .replace(/ \(rotors\)/g, '')
      .replace(/\b(the|The) title\b(?! words)/g, (_, the: string) => `${the} ${PAPER(region)}`)
      .replace(WORD, (m) => keepCase(m, swap.get(m.toLowerCase()) ?? m));
  done.set(key, out);
  return out;
}
