// The ad checked on the "Check an ad" page, on its way into a car the user is adding now ("Add this car"). In memory
// only, and dropped as soon as they go back, so an ad never ends up on another car.
export interface ListingDraft {
  text: string;
  askingPrice: number | null;
  mileage: number | null;
  mileageUnit: 'mi' | 'km' | null;
}

let draft: ListingDraft | null = null;

export const setListingDraft = (d: ListingDraft | null) => {
  draft = d;
};
export const getListingDraft = () => draft;
