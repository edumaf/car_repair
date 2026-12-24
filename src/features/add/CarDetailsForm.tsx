// Optional details when adding a car: asking price, mileage (in the region's unit), seller type.
import { View } from 'react-native';

import { currencyAffix, defaultMileageUnit, exampleAmount, formatNumber, getRegion } from '@/core/region';
import type { CarPurpose, MileageUnit, SellerType } from '@/core/types';
import { AppText } from '@/design/components/AppText';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { parseNumber, parsePrice } from '@/core/parseNumber';
import { TextField } from '@/design/components/TextField';
import { space } from '@/design/tokens';
import { useRegion } from '@/hooks/useRegion';
import { getFlags } from '@/state/appFlags';
import { getListingDraft } from '@/state/listingDraft';
import { tr } from '@/core/i18n/i18n';

export interface CarDetails {
  price: string;
  mileage: string;
  /** "me": the user's own car, for sale (saved as the car's purpose). */
  seller: SellerType | 'me';
}

/** Nothing filled in yet, except who is selling when it's their own car, and what an ad they just checked says. */
export const newDetails = (): CarDetails => {
  const ad = getListingDraft();
  const sameUnit = !ad?.mileageUnit || ad.mileageUnit === defaultMileageUnit(getRegion());
  return {
    price: ad?.askingPrice ? String(ad.askingPrice) : '',
    mileage: ad?.mileage && sameUnit ? String(ad.mileage) : '',
    seller: getFlags().adding === 'sell' ? 'me' : 'unknown',
  };
};

/** The seller choice as it is saved with the car. */
export const sellerValues = (seller: CarDetails['seller']): { sellerType: SellerType; purpose: CarPurpose } =>
  seller === 'me' ? { sellerType: 'private', purpose: 'sell' } : { sellerType: seller, purpose: 'buy' };

const SELLER_CHOICES = [
  { value: 'private', label: 'Private seller' },
  { value: 'dealer', label: 'Dealer' },
  { value: 'me', label: 'Me' },
  { value: 'unknown', label: 'Not sure' },
] as const;

export function useDetailsValues(d: CarDetails): {
  askingPrice: number | null;
  mileage: number | null;
  sellerType: SellerType;
  purpose: CarPurpose;
  mileageUnit: MileageUnit;
} {
  const region = useRegion();
  return {
    askingPrice: parsePrice(d.price),
    mileage: parseNumber(d.mileage),
    ...sellerValues(d.seller),
    mileageUnit: defaultMileageUnit(region),
  };
}

export function CarDetailsForm({
  value,
  onChange,
  heading = 'Optional details',
  unit: fixedUnit,
  bought = false,
}: {
  value: CarDetails;
  onChange: (d: CarDetails) => void;
  heading?: string | null;
  /** A saved car keeps the unit it was added with; a new car uses the region's. */
  unit?: MileageUnit;
  /** A car they already bought: the price is theirs, and there's no seller to ask about. */
  bought?: boolean;
}) {
  const region = useRegion();
  const unit = fixedUnit ?? defaultMileageUnit(region);
  return (
    <View style={{ gap: space.lg }}>
      {heading ? <AppText variant="heading">{heading}</AppText> : null}
      <TextField
        label={bought || value.seller === 'me' ? 'Your price' : 'Asking price'}
        {...currencyAffix(region)}
        keyboardType="number-pad"
        value={value.price}
        onChangeText={(price) => onChange({ ...value, price })}
        placeholder={tr('e.g. {n}', { n: exampleAmount(region === 'us' ? 15900 : 8500, region) })}
      />
      <TextField
        label="Mileage"
        suffix={unit}
        keyboardType="number-pad"
        value={value.mileage}
        onChangeText={(mileage) => onChange({ ...value, mileage })}
        placeholder={tr('e.g. {n}', { n: formatNumber(unit === 'mi' ? 62000 : 120000, region) })}
      />
      {bought ? null : (
        <ChoiceChips
          label="Who’s selling?"
          choices={SELLER_CHOICES}
          value={value.seller}
          onChange={(seller) => onChange({ ...value, seller })}
        />
      )}
    </View>
  );
}
