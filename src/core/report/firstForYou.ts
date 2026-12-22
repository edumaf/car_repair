// "What worries you most? We'll put that first." (welcome): the one row on top of a car's report, until it's done.
// Pure TS.
export const WORRIES = ['hidden', 'overpaying', 'scams', 'paperwork'] as const;
export type Worry = (typeof WORRIES)[number];
export const worryFrom = (saved: string | null | undefined): Worry | null => WORRIES.find((w) => w === saved) ?? null;

export interface FirstStep {
  id: 'model' | 'price' | 'listing' | 'papers';
  title: string;
  subtitle: string;
}

export function firstForYou(
  worry: Worry | null,
  car: {
    /** Checks answered so far. */
    checked: number;
    /** The ad's text is saved, so it was checked. */
    hasListing: boolean;
    /** Similar cars added to the price check. */
    comparables: number;
    /** Known problems on the model page; null when there is no page. */
    knownProblems: number | null;
  },
): FirstStep | null {
  switch (worry) {
    case 'scams':
      return car.hasListing
        ? null
        : { id: 'listing', title: 'First, check the ad for scams', subtitle: 'Paste its text and we look for the usual warning signs' };
    case 'overpaying':
      return car.comparables
        ? null
        : { id: 'price', title: 'First, is the price fair?', subtitle: 'Compare it with similar cars for sale' };
    case 'hidden':
      return car.checked || !car.knownProblems
        ? null
        : { id: 'model', title: 'First, what usually breaks', subtitle: 'Known problems of this model and how to spot them' };
    case 'paperwork':
      return car.checked ? null : { id: 'papers', title: 'First, the papers', subtitle: 'The inspection starts with them, one by one' };
    default:
      return null;
  }
}
