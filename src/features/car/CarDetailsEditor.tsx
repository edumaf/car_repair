// The car's asking price, mileage and seller, with an Edit button: they were only settable while adding the car, so
// a car saved without them could never get a fair price range (owner, phone test 2026-12-07).
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { isMine, priceWanted } from '@/core/deal/deal';
import { tr } from '@/core/i18n/i18n';
import { formatNumber, money } from '@/core/region';
import type { CarRecord } from '@/db/carsRepository';
import { AppText } from '@/design/components/AppText';
import { InfoLine } from '@/design/components/InfoLine';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { parseNumber, parsePrice } from '@/core/parseNumber';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { CarDetailsForm, sellerValues, type CarDetails } from '@/features/add/CarDetailsForm';
import { useUpdateCar } from '@/hooks/useCars';

const SELLER_LABELS = { private: 'Private seller', dealer: 'Dealer', unknown: 'Seller not set', me: 'I’m selling it' } as const;
const sellerOf = (car: CarRecord): CarDetails['seller'] => (car.purpose === 'sell' ? 'me' : car.sellerType);

/** A car they bought: its seller and what that seller asked are history; the price that matters now is theirs. */
const isBought = (car: CarRecord) => isMine(car) && car.purpose === 'buy';
const priceOf = (car: CarRecord) => (isBought(car) ? priceWanted(car) : car.askingPrice);

const fromCar = (car: CarRecord): CarDetails => ({
  price: priceOf(car) != null ? String(priceOf(car)) : '',
  mileage: car.mileage != null ? String(car.mileage) : '',
  unit: car.mileageUnit,
  seller: sellerOf(car),
});

/** One fact as a chip: dashed "+ Asking price" while it's missing, the value once it's set. Tapping edits. */
function DetailChip({ value, empty, onPress }: { value: string | null; empty: string; onPress: () => void }) {
  const t = useTheme();
  const set = value !== null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={set ? tr('{value}. Edit', { value }) : tr('Add {what}', { what: tr(empty).toLowerCase() })}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        set
          ? { backgroundColor: t.surface, borderColor: t.border, borderStyle: 'solid' }
          : { borderColor: t.borderStrong, borderStyle: 'dashed' },
        pressed && { opacity: 0.7 },
      ]}>
      {set ? null : <Ionicons name="add" size={16} color={t.brand} />}
      <AppText variant="label" tone={set ? 'ink' : 'muted'} raw={set}>
        {set ? value : empty}
      </AppText>
    </Pressable>
  );
}

/** `hint` explains why the details matter here (e.g. the price check needs both). `variant="chips"`: the car report's
 *  compact row of chips under the dashboard instead of a card. */
export function CarDetailsEditor({ car, hint, variant = 'card' }: { car: CarRecord; hint?: string; variant?: 'card' | 'chips' }) {
  const update = useUpdateCar(car.id);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CarDetails>(() => fromCar(car));
  const seller = sellerOf(car);
  const bought = isBought(car);
  const price = priceOf(car);
  const missing = price == null || car.mileage == null;
  const edit = () => {
    setForm(fromCar(car));
    setEditing(true);
  };

  if (!editing && variant === 'chips') {
    // Each chip opens the form, filled in or not.
    return (
      <View style={styles.chips}>
        <DetailChip
          value={price != null ? money(price) : null}
          empty={bought || seller === 'me' ? 'Your price' : 'Asking price'}
          onPress={edit}
        />
        <DetailChip value={car.mileage != null ? `${formatNumber(car.mileage)} ${car.mileageUnit}` : null} empty="Mileage" onPress={edit} />
        {bought ? null : <DetailChip value={seller !== 'unknown' ? tr(SELLER_LABELS[seller]) : null} empty="Seller" onPress={edit} />}
      </View>
    );
  }

  if (!editing) {
    return (
      <Card>
        <View style={styles.row}>
          <InfoLine
            style={{ flex: 1 }}
            variant="label"
            tone="muted"
            parts={[
              price != null
                ? tr(bought || seller === 'me' ? 'I’m asking {price}' : 'Asking {price}', { price: money(price) })
                : tr('No asking price'),
              car.mileage != null ? `${formatNumber(car.mileage)} ${car.mileageUnit}` : tr('No mileage'),
              bought ? null : tr(SELLER_LABELS[seller]),
            ]}
          />
        </View>
        {missing && hint ? <AppText variant="label">{hint}</AppText> : null}
        <Button
          label={missing ? 'Add price and mileage' : 'Edit price and mileage'}
          icon="create-outline"
          kind={missing ? 'primary' : 'secondary'}
          onPress={edit}
        />
      </Card>
    );
  }

  return (
    <Card>
      <CarDetailsForm value={form} onChange={setForm} heading={null} bought={bought} />
      <Button
        label="Save"
        icon="checkmark"
        loading={update.isPending}
        onPress={() =>
          update.mutate(
            bought
              ? { targetPrice: parsePrice(form.price), mileage: parseNumber(form.mileage), mileageUnit: form.unit }
              : {
                  askingPrice: parsePrice(form.price),
                  mileage: parseNumber(form.mileage),
                  mileageUnit: form.unit,
                  ...sellerValues(form.seller),
                },
            { onSuccess: () => setEditing(false) },
          )
        }
      />
      <Button label="Cancel" kind="ghost" onPress={() => setEditing(false)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: minTouch,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
