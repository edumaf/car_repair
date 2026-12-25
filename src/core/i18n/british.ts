// English as it's said in each region. The app's texts are the translation keys: the screens and the checklist are
// written in American English, the car pages in British English with kilometres. Here everybody gets their own: tyre,
// bonnet, gearbox and the papers a car has in that country outside the US; hood, transmission and gas in the US; miles
// in the US and the UK, kilometres elsewhere. Pure TS.
import type { Region } from '../region';

/** The paper that says whose car it is. */
const PAPER = (region: Region) => (region === 'uk' ? 'V5C logbook' : 'registration document');

/** Whole texts that mean something only in the US. */
export const WHOLE: Record<string, string | Partial<Record<Region | 'else', string>>> = {
  // The yearly inspection has a name in the UK, and its papers don't say the mileage.
  "What's the exact mileage, and does it match the title and the service records?": {
    uk: "What's the exact mileage, and does it match the MOT history and the service records?",
    else: "What's the exact mileage, and does it match the papers and the service records?",
  },
  'Compare odometer with records, inspection stickers and listing.': {
    uk: 'Compare the mileage with the service records, the MOT history and the ad.',
    else: 'Compare the mileage with the service records, the inspection papers and the ad.',
  },
  'Without a valid inspection you may not be allowed to drive it home, and it may need repairs to pass.': {
    uk: 'Without a valid MOT you can’t drive it on the road, except to a booked MOT test, and it may need repairs to pass.',
    else: 'Without a valid inspection you may not be allowed to drive it home, and it may need repairs to pass.',
  },
  'Why has the inspection run out, and what does the car need to pass it?': {
    uk: 'Why has the MOT run out, and what does the car need to pass it?',
    else: 'Why has the inspection run out, and what does the car need to pass it?',
  },
  'Is all emissions equipment installed and passing inspection?': {
    uk: 'Is all emissions equipment still fitted, and did it pass the last MOT?',
    else: 'Is all emissions equipment still fitted, and did it pass the last inspection?',
  },
  'Not urgent to drive, but it will fail an emissions inspection. A catalytic converter is expensive: check the cheap causes first.': {
    uk: 'Not urgent to drive, but it will fail the MOT emissions test. A catalytic converter is expensive: check the cheap causes first.',
    else: 'Not urgent to drive, but it will fail an emissions inspection. A catalytic converter is expensive: check the cheap causes first.',
  },
  'OBD2 scan (optional, ~$20 reader)': 'OBD2 scan (optional, with a cheap reader)',
  'Can I see the title? Is it clean and in your name?': {
    uk: 'Can I see the V5C logbook? Is it in your name, and was the car ever written off?',
    else: 'Can I see the registration document? Is it in your name, and was the car ever written off?',
  },
  'It’s on the driver’s door-jamb sticker and at the base of the windshield (driver side). It’s also on the title and in the ad.': {
    uk: 'It’s on the driver’s door-jamb sticker and at the base of the windscreen (driver side). It’s also in the V5C logbook and in the ad.',
    else: 'It’s on the driver’s door-jamb sticker and at the base of the windscreen (driver side). It’s also in the registration document and in the ad.',
  },
  'Pay at a bank or with a traceable method when the papers are signed. Never wire money in advance.': {
    uk: 'Pay by bank transfer when you sign, never before you’ve seen the car.',
    else: 'Pay by bank transfer or at a bank when the papers are signed. Never send money in advance.',
  },
  'Asking for a deposit, wire transfer or gift cards before you’ve seen the car.':
    'Asking for a deposit, a bank transfer up front or gift cards before you’ve seen the car.',
  'Requests for wire transfers, gift cards or crypto, especially before you see the car, are classic scam patterns.':
    'Requests for a bank transfer up front, gift cards or crypto, especially before you see the car, are classic scam patterns.',
  'Plug in (Level 2 or the included cable) and confirm it starts charging.':
    'Plug in (a wallbox or the cable supplied) and confirm it starts charging.',
  'Look for a water line or mud inside headlights, taillights and the trunk spare-tire well.':
    'Look for a water line or mud inside the headlights, the tail lights and the spare-wheel well in the boot.',
  'Silt or mud in spare-tire well': 'Silt or mud in the spare-wheel well',
  'Sway bar (stabilizer) links, pair': 'Anti-roll bar links, pair',
  'Worn sway bar (stabilizer) links': 'Worn anti-roll bar links',
  'Yearly test': { uk: 'MOT', else: 'Yearly test' },
  'At the yearly inspection': { uk: 'At the MOT', else: 'At the yearly inspection' },
  'How often this model fails the yearly inspection the first time': {
    uk: 'How often this model fails the MOT the first time',
    else: 'How often this model fails the yearly inspection the first time',
  },
  'Look for brands like Salvage, Rebuilt, Flood, Lemon, Junk.': {
    uk: 'Look for Cat S, Cat N, written off or salvage.',
    else: 'Look for words like total loss, salvage or rebuilt.',
  },
  "DPF removed ('deleted'): illegal in the US": "DPF removed ('deleted'): illegal on public roads",
  'Compare the shown range at 100% to the original EPA range.': 'Compare the shown range at 100% to its official range when new.',
  'Petrol / gas': 'Petrol',
  'Petrol / gasoline': 'Petrol',
  'Fuel / petrol / diesel': 'Petrol / diesel',
  'Flashing check engine': 'Flashing engine warning light',
  'Amber or yellow (check engine, ABS, airbag, tire pressure): get it checked soon. A flashing check-engine light means stop.':
    'Amber or yellow (engine, ABS, airbag, tyre pressure): get it checked soon. A flashing engine warning light means stop.',
  'Are you okay with me getting a pre-purchase inspection at a nearby shop?':
    'Are you okay with me getting a pre-purchase inspection at a nearby garage?',
  'Has a shop diagnosed it? Do you have the code or the quote?': 'Has a garage diagnosed it? Do you have the code or the quote?',
  'Which shop repaired it and do you have the invoice or insurance report?':
    'Which garage repaired it and do you have the invoice or insurance report?',
  'Exhaust gas can get into the cabin: drive only to the nearest repair shop, windows open':
    'Exhaust gas can get into the cabin: drive only to the nearest garage, windows open',
  'Ask for a battery health report (many shops and some apps can do it) before buying':
    'Ask for a battery health report (many garages and some apps can do it) before buying',
  'Check-engine light on? A cheap OBD2 reader (about $20) or any parts store can read the code. Then search it above.':
    'Engine warning light on? A cheap OBD2 reader or any garage can read the code. Then search it above.',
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
  "Some dealers pose as private sellers ('curbstoners'): ask whose name is on the title.":
    'Dealers posing as private sellers often sell cars with hidden problems.',
  'Title words spotted:': 'Words spotted in the papers:',
  'The ad has a serious warning sign (title, legal or structural).': 'The ad has a serious warning sign (papers, legal or structural).',
  'The ad has {n} serious warning signs (title, legal or structural).':
    'The ad has {n} serious warning signs (papers, legal or structural).',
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
  ['gas pedal', 'accelerator pedal'],
  ['press the gas', 'press the accelerator'],
  ['backup camera', 'reversing camera'],
  ['rearview camera', 'reversing camera'],
  ['headliner', 'headlining'],
  ['oil pan', 'sump'],
  ['tie rod ends', 'track rod ends'],
  ['tie-rod ends', 'track rod ends'],
  ['tie rods', 'track rods'],
  ['tie rod', 'track rod'],
  ['at dealers', 'at main dealers'],
  ['a dealer of the make', 'a main dealer'],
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
  ['behavior', 'behaviour'],
  ['transmission fluid', 'gearbox oil'],
  ['transmission', 'gearbox'],
  ['a check-engine light', 'an engine warning light'],
  ['check engine light', 'engine warning light'],
  ['check-engine light', 'engine warning light'],
  ['check engine', 'engine warning light'],
];
/** Whole texts of the car pages that need other words in the US. */
export const WHOLE_US: Record<string, string> = {
  'Petrol / gas': 'Gas',
  'Petrol / gasoline': 'Gas',
  'Fuel / petrol / diesel': 'Gas / diesel',
  // "Reliable gas" alone would be about the fuel.
  'Reliable petrol': 'Reliable gas engine',
  'The 1.6 petrol is the simplest choice': 'The 1.6 gas engine is the simplest choice',
  'The 325i/330i (N52) is the most durable petrol': 'The 325i/330i (N52) is the most durable gas engine',
  'The manual 1.6/2.0 petrol avoids the PowerShift gearbox': 'The 1.6/2.0 gas engine with a manual avoids the PowerShift transmission',
  'Clicking when turning at full lock': 'Clicking when the wheel is turned all the way',
  'Warped or worn brake discs (rotors)': 'Warped or worn brake rotors',
  'Reliable petrol, roomy': 'Reliable gas engine, roomy',
  'Reliable petrol, good to drive': 'Reliable gas engine, good to drive',
  'Reliable petrol and hybrid': 'Reliable gas and hybrid engines',
  'Stylish, reliable petrol': 'Stylish, reliable gas engine',
  'Tough, reliable petrol': 'Tough, reliable gas engine',
};
/** The words of the car pages, for the US. */
const US_WORDS: readonly (readonly [string, string])[] = [
  ['petrols', 'gas engines'],
  ['petrol', 'gas'],
  ['labour', 'labor'],
  ['behaviour', 'behavior'],
  ['vapour', 'vapor'],
  ['refuelling', 'refueling'],
  ['crystallised', 'crystallized'],
  ['galvanised', 'galvanized'],
  ['immobiliser', 'immobilizer'],
  ['recognising', 'recognizing'],
  ['ageing', 'aging'],
  ['licences', 'licenses'],
  ['wheel nuts', 'lug nuts'],
  ['bushes', 'bushings'],
  ['misty windows', 'foggy windows'],
  ['flat battery', 'dead battery'],
  ['keeps going flat', 'keeps dying'],
  ['at full lock', 'with the wheel turned all the way'],
  ['cheap to put right', 'cheap to fix'],
  ['problem to sort', 'problem to fix'],
  ['problems to sort', 'problems to fix'],
  ['what to sort', 'what to fix'],
  ['papers to sort', 'papers to finish'],
  ['put the ad up', 'post the ad'],
  ['sort, then sell', 'fix, then sell'],
  ['which garage', 'which shop'],
  ['the garage that looked after it', 'the shop that looked after it'],
  ['go to a garage', 'go to a shop'],
  ['have a garage', 'have a shop'],
  ['garage job', 'shop job'],
  ['metal on disc', 'metal on rotor'],
  ['pad-and-disc', 'pad-and-rotor'],
  ['brake discs', 'brake rotors'],
  ['pads and discs', 'pads and rotors'],
  ['discs', 'rotors'],
  ['mpv', 'minivan'],
  ['7 °C', '45 °F'],
  ['gearbox oil', 'transmission fluid'],
  ['gearboxes', 'transmissions'],
  ['gearbox', 'transmission'],
  ['bonnet', 'hood'],
  ['windscreen', 'windshield'],
  ['motorway', 'highway'],
  ['handbrake', 'parking brake'],
  ['number plate', 'license plate'],
  ['grey', 'gray'],
  ['a few litres', 'a gallon or two'],
  ['litres', 'liters'],
  ['estate', 'wagon'],
  ['saloon', 'sedan'],
  ['indicators', 'turn signals'],
  ['aluminium', 'aluminum'],
  ['propshaft', 'driveshaft'],
  ['tow bar', 'tow hitch'],
  ['handbook', 'owner’s manual'],
  ['catalogue', 'catalog'],
  ['earth', 'ground'],
  ['sills', 'rocker panels'],
  ['judder', 'shudder'],
  ['registration document', 'title or registration'],
  ['a garage does it', 'a shop does it'],
  ['any garage', 'any shop'],
];
const swapper = (words: readonly (readonly [string, string])[]) => {
  const found = new RegExp(`\\b(${words.map(([from]) => from.replace('+', '\\+')).join('|')})\\b`, 'gi');
  const swap = new Map(words);
  return (text: string) => text.replace(found, (m) => keepCase(m, swap.get(m.toLowerCase()) ?? m));
};
const keepCase = (from: string, to: string) => (from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to);

const outsideUs = swapper(WORDS);
const inUs = swapper(US_WORDS);

/** Kilometres in the car pages, as miles where people drive in miles. Rounded like the "about" they stand for. */
const MILES: Record<string, string> = {
  '60,000 km': '40,000 miles',
  '10,000-15,000 km': '6,000-9,000 miles',
  '80,000-120,000 km': '50,000-75,000 miles',
  '30-60 km/h': '20-40 mph',
  '40-60 km/h': '25-40 mph',
  '40-80 km/h': '25-50 mph',
  '70-100 km/h': '45-60 mph',
  '90-120 km/h': '55-75 mph',
};
const KM: Record<string, string> = {
  '30 mph': '50 km/h',
  '55–70 mph': '90–110 km/h',
  '60k–105k miles': '100,000–170,000 km',
};
function distances(text: string, region: Region): string {
  if (!/\b(km|mi|miles|mph)\b/.test(text)) return text;
  // "60,000 km / 40,000 mi": each country reads its own half.
  const both = /([\d,]+) km \/ ([\d,]+) mi\b/;
  if (region !== 'us' && region !== 'uk') return text.replace(both, '$1 km').replace(/[\dk–]+ (?:mph|miles)\b/g, (m) => KM[m] ?? m);
  return text
    .replace(both, '$2 miles')
    .replace('1 L per 1,000 km', region === 'us' ? '1 quart per 600 miles' : '1 litre per 600 miles')
    .replace('(date and km)', '(date and mileage)')
    .replace('(km or years', '(miles or years')
    .replace(/[\d,-]+ km(?:\/h)?/g, (m) => MILES[m] ?? m);
}

const done = new Map<string, string>();
/** An English text as it's said in this region. Variables in {braces} aren't touched. */
export function englishFor(text: string, region: Region): string {
  const key = `${region}|${text}`;
  const known = done.get(key);
  if (known !== undefined) return known;
  let out: string;
  if (region === 'us') {
    // The boot of a joint or a wiper blade is a boot everywhere.
    const boots = text.replace(/((?:rubber|torn|sealed|joint) )?\b(boot)\b/gi, (m, of: string | undefined, b: string) =>
      of ? m : keepCase(b, 'trunk'),
    );
    out = WHOLE_US[text.trim()] ?? distances(inUs(boots), region);
  } else {
    const whole = WHOLE[text.trim()];
    const said = typeof whole === 'object' ? (whole[region] ?? whole.else) : whole;
    out =
      said ??
      distances(
        outsideUs(
          text.replace(/ \(rotors\)/g, '').replace(/\b(the|The) title\b(?! words)/g, (_, the: string) => `${the} ${PAPER(region)}`),
        ),
        region,
      );
  }
  done.set(key, out);
  return out;
}
