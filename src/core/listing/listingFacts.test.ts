import { listingFacts } from './listingFacts';

describe('listingFacts', () => {
  it.each<[string, string, object]>([
    ['2013 Nissan Altima, $7,900, 98,000 miles. Clean title.', '$', { price: 7900, mileage: 98_000, mileageUnit: 'mi' }],
    ['Vând VW Golf 6, 7.900 €, 180.000 km, 2012', '€', { price: 7900, mileage: 180_000, mileageUnit: 'km' }],
    ['Preț 8500 euro negociabil. 210000 km reali', '€', { price: 8500, mileage: 210_000, mileageUnit: 'km' }],
    ['€8 500 · 98k miles', '€', { price: 8500, mileage: 98_000, mileageUnit: 'mi' }],
    ['Honda Accord import SUA, 8.900 €, 60.000 mile', '€', { price: 8900, mileage: 60_000, mileageUnit: 'mi' }],
    ['Logan 2014, 3.200 euro, 180 mii km', '€', { price: 3200, mileage: 180_000, mileageUnit: 'km' }],
    ['Passat B8 11.500 €, 150 tkm', '€', { price: 11_500, mileage: 150_000, mileageUnit: 'km' }],
    ['Octavia, 7900 €, 210.000 de km reali', '€', { price: 7900, mileage: 210_000, mileageUnit: 'km' }],
    ['£3,250 ono, 88k mi, MOT till June', '£', { price: 3250, mileage: 88_000, mileageUnit: 'mi' }],
  ])('%s', (text, symbol, facts) => expect(listingFacts(text, symbol)).toEqual(facts));

  it.each<[string, string]>([
    ['Was $9,000, now $8,500. Timing belt done at 120,000 miles, now 150,000 miles.', '$'], // two of each: ask the user
    ['Rate de la 150 €/lună, avans 500 €', '€'],
    ['35.000 lei', '€'], // another currency
    ['Only $299 per month, 5.4 l/100 km, 180 km/h, 2012', '$'],
    ['7900', ''], // region without a currency
    ['', '$'],
  ])('takes nothing from %j', (text, symbol) =>
    expect(listingFacts(text, symbol)).toEqual({ price: undefined, mileage: undefined, mileageUnit: undefined }),
  );
});
