// The car's asking price, mileage and seller, with an Edit button: they were only settable while adding the car, so
// a car saved without them could never get a fair price range (owner, phone test 2026-12-07).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { tr } from '@/core/i18n/i18n';
import { formatNumber, money } from '@/core/region';
import type { CarRecord } from '@/db/carsRepository';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { parseNumber } from '@/design/components/TextField';
import { space } from '@/design/tokens';
import { CarDetailsForm, type CarDetails } from '@/features/add/CarDetailsForm';
import { useUpdateCar } from '@/hooks/useCars';

const SELLER_LABELS = { private: 'Private seller', dealer: 'Dealer', unknown: 'Seller not set' } as const;

const fromCar = (car: CarRecord): CarDetails => ({
  price: car.askingPrice != null ? String(car.askingPrice) : '',
  mileage: car.mileage != null ? String(car.mileage) : '',
  seller: car.sellerType,
});

/** `hint` explains why the details matter here (e.g. the price check needs both). */
export function CarDetailsEditor({ car, hint }: { car: CarRecord; hint?: string }) {
  const update = useUpdateCar(car.id);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CarDetails>(() => fromCar(car));
  const missing = car.askingPrice == null || car.mileage == null;

  if (!editing) {
    return (
      <Card>
        <View style={styles.row}>
          <AppText variant="label" tone="muted" style={{ flex: 1 }}>
            {[
              car.askingPrice != null ? tr('Asking {price}', { price: money(car.askingPrice) }) : tr('No asking price'),
              car.mileage != null ? `${formatNumber(car.mileage)} ${car.mileageUnit}` : tr('No mileage'),
              tr(SELLER_LABELS[car.sellerType]),
            ].join(' · ')}
          </AppText>
        </View>
        {missing && hint ? <AppText variant="label">{hint}</AppText> : null}
        <Button
          label={missing ? 'Add price and mileage' : 'Edit price and mileage'}
          icon="create-outline"
          kind={missing ? 'primary' : 'secondary'}
          onPress={() => {
            setForm(fromCar(car));
            setEditing(true);
          }}
        />
      </Card>
    );
  }

  return (
    <Card>
      <CarDetailsForm value={form} onChange={setForm} heading={null} unit={car.mileageUnit} />
      <Button
        label="Save"
        icon="checkmark"
        loading={update.isPending}
        onPress={() =>
          update.mutate(
            { askingPrice: parseNumber(form.price), mileage: parseNumber(form.mileage), sellerType: form.seller },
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
});
