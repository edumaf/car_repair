// The ad check knows English, Romanian and German. An ad in another language must never come out as "Looks normal": the
// app just can't read it. Told by the small words every ad is full of. Pure TS.
const KNOWN = new Set(
  (
    'the and with for this has have very good new car runs drives miles owner price only not you please call selling sale service clean title history ' +
    'este sunt nu si sau cu din pentru foarte stare buna masina vand rog accept orice fara are bine unic proprietar fabricatie distributie revizie anvelope inmatriculata recent pret ' +
    'und der die das mit nicht ist sehr guter zustand verkaufe fahrzeug bei fur auf ein eine wurde neu preis reifen gepflegt scheckheft hand'
  ).split(' '),
);
const OTHER = new Set(
  // French, Italian, Spanish, Portuguese, Polish, Czech, Hungarian, Dutch, Turkish: only words the three above don't have
  // ("motor" and "auto" are everybody's).
  (
    'une les est avec tres vends vendre voiture etat moteur boite roues controle technique sans pour essence pneus prix entretien vehicule annee ' +
    'vendo macchina con molto della sono gomme motore cambio unico proprietario tagliando revisione prezzo chilometri benzina anno ottime condizioni ' +
    'coche sin itv piezas muy buen estado precio puertas ruedas correa distribucion revisiones kilometros gasolina diesel ano dueno particular ' +
    'carro bom estado preco quilometros muito vendo pneus gasolina portas ' +
    'sprzedam samochod bardzo dobry stan silnik cena przebieg rok bez wypadkowy opony skrzynia biegow jest polecam uszkodzony uszkodzone dokumentow ' +
    'prodam velmi dobry stav cena najeto rok pneumatiky ' +
    'elado nagyon allapotban evjarat gumi ' +
    'koop goede staat zeer nette geen prijs bouwjaar banden onderhoud beurt ' +
    'satilik arac cok temiz degisen boya yok hasar kayitli'
  ).split(' '),
);
/** Letters of an alphabet the app has no words in (Cyrillic, Greek, Arabic, Chinese…). */
const LATIN = /\p{Script=Latin}/gu;
const LETTER = /\p{L}/gu;

/** True when there's enough text to tell, and it isn't English, Romanian or German. */
export function isUnreadable(text: string | null | undefined): boolean {
  if (!text) return false;
  const letters = text.match(LETTER)?.length ?? 0;
  if (letters >= 12 && (text.match(LATIN)?.length ?? 0) < letters / 2) return true;
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(/\p{L}+/gu);
  if (!words) return false;
  const known = words.filter((w) => KNOWN.has(w)).length;
  const other = words.filter((w) => OTHER.has(w) && !KNOWN.has(w)).length;
  return other > known && (other >= 2 || (known === 0 && words.length >= 3));
}
