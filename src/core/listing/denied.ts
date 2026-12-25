// Does the ad say the warning sign, or that there is none? "No accidents, leaks or flood damage" and "Unfallwagen: Nein"
// are good news; "no rust salvage title" is not: most ads have no commas, so a "no" only covers the word it belongs to.
// Works on cleaned text (lower case, no accents). English, Romanian and German. Pure TS.

const NO =
  /(?<![a-z0-9'])(?:no|not|never|without|zero|nu|n-a|n-are|fara|nici|niciun|nicio|niciodata|kein|keine|keinen|keiner|keinerlei|nicht|nie|niemals|ohne|[a-z]+n't)(?![a-z0-9'])/g;
/** "nothing but", "only": turn it around again. */
const EXCEPTION = /\b(?:but|only|except|just|decat|doar|numai|nur|aber|ausser)\b/;
/** Its own "no": "no title", "nu porneste". */
const OWN_NEGATION = /^(?:no|not|nu|fara|kein|keine|ohne|nicht)\b/;

/** Words that may stand between the "no" and what it's about: "has never HAD ANY SIGNS OF flood damage". */
const LIGHT = new Set(
  (
    'a an the any another had has have having been be is are was were ever even single known previous prior serious major minor big real hidden structural ' +
    'visible obvious reported recorded listed sign signs of evidence trace traces history record records kind type sort in it its to for from need needs needed ' +
    'accept accepting accepts take taking takes use using do does did got get gets more at all with as this that my your ask asking want car vehicle truck ' +
    'are au avut avea a fost este e sunt era mai un o vreun vreo niciun nicio niciodata deloc semne semn urme urma de cu din pe s-a s-au mi-a accept cer vreau iau ' +
    'primesc face prezinta masina autoturismul implicata in ' +
    'hat hatte haben je jemals war ist sind einen eine einem ein keinen irgendwelche anzeichen spuren von der die das dem den bekannt bekannte bekannten grossen grosse ' +
    'grosseren groberen sichtbare sichtbaren es im'
  ).split(' '),
);
const light = (words: string) => (words.match(/[a-z0-9'-]+/g) ?? []).every((w) => LIGHT.has(w));

const SEPARATOR = /,|\/|&|\b(?:or|nor|sau|ori|nici|oder|noch|and|si|und)\b/g;
const OR = /^(?:\/|or|nor|sau|ori|nici|oder|noch)$/;
/** ", leaks or rust": the list goes on to an "or" after the phrase, so it's still the list of what isn't there. */
const LIST_GOES_ON = /^(?: [a-z0-9'-]+){0,2}(?:\s*,(?: [a-z0-9'-]+){1,3}){0,4}\s*,?\s*(?:or|nor|sau|ori|oder|etc)\b/;

/** "Salvage title? NO", "Unfallwagen: Nein", "flood damage - none". Not "salvage title: no issues". */
const ANSWERED_NO =
  /^(?: (?:title|vehicle|car|damage|history))?(?:\s*[:?=-]+\s*(?:no|none|never|nope|nu|niciodata|nein|keine?r?|0)(?=\s*(?:[.,;!?\n)|/]|$)|\s+[^\s:]+(?: [^\s:]+)?\s*:)| none\b)/;
/** "Airbag light is not on", "wire transfer not accepted", "Bastler bitte nicht melden". */
const SAID_NOT =
  /^ (?:(?:is|are|was|were) (?:not|never) (?:on|lit|accepted|an option|needed|present|possible)|(?:is|are) off|not (?:accepted|required|needed)|nu (?:e|este|sunt) (?:aprins|aprinsa|cazul)|(?:bitte )?nicht (?:melden|anrufen|erwunscht|vorhanden))\b/;

/** `before` / `after`: the cleaned text around the phrase. */
export function isDenied(phrase: string, before: string, after: string): boolean {
  if (OWN_NEGATION.test(phrase)) return false;
  if (ANSWERED_NO.test(after) || SAID_NOT.test(after)) return true;
  const sentence = before.slice(Math.max(...[...before.matchAll(/[!?;\n]|\.(?!\d)/g)].map((m) => m.index + 1), 0));
  const no = [...sentence.matchAll(NO)].at(-1);
  if (!no) return false;
  const between = sentence.slice(no.index + no[0].length);
  if (EXCEPTION.test(between) || between.length > 120) return false;
  const last = [...between.matchAll(SEPARATOR)].at(-1);
  if (!last) return light(between);
  if (!light(between.slice(last.index + last[0].length))) return false;
  return OR.test(last[0]) || (last[0] === ',' && LIST_GOES_ON.test(after));
}
