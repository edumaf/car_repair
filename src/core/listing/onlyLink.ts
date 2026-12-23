// People paste the ad's link more often than its text. The app can't open links, so a link alone must never come out
// as "Looks normal", and neither must a word or two ("golf 6").
import { matchListingFlags } from './matchListingFlags';

const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}@])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ro|com|net|de|uk|eu|org|it|fr|es|app|me)\/\S+/giu;

/** A link with nothing to check around it (a share sheet adds the ad's title: up to 8 words still count as no text). */
export function isOnlyLink(text: string | null | undefined): boolean {
  if (!text) return false;
  const rest = text.replace(LINK, ' ');
  if (rest === text) return false;
  return (rest.match(/[\p{L}\p{N}]+/gu) ?? []).length <= 8;
}

const MIN_WORDS = 4;
/** Too little text to say anything about: a few words with no warning sign in them. */
export function isTooShort(text: string | null | undefined): boolean {
  const words = text?.match(/[\p{L}\p{N}.,]+/gu) ?? [];
  return words.length > 0 && words.length < MIN_WORDS && matchListingFlags(text!).length === 0;
}

/** Why this text can't be checked yet, or null when it can. An empty box is no reason: nothing was pasted. */
export const cantCheck = (text: string | null | undefined): 'link' | 'short' | null =>
  isOnlyLink(text) ? 'link' : isTooShort(text) ? 'short' : null;
