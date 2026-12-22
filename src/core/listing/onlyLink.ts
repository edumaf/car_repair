// People paste the ad's link more often than its text. The app can't open links, so a link alone must never come out
// as "Looks normal".
const LINK = /(?:https?:\/\/|www\.)\S+|(?<![\p{L}\p{N}@])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ro|com|net|de|uk|eu|org|it|fr|es|app|me)\/\S+/giu;

/** A link with nothing to check around it (a share sheet adds the ad's title: up to 8 words still count as no text). */
export function isOnlyLink(text: string | null | undefined): boolean {
  if (!text) return false;
  const rest = text.replace(LINK, ' ');
  if (rest === text) return false;
  return (rest.match(/[\p{L}\p{N}]+/gu) ?? []).length <= 8;
}
