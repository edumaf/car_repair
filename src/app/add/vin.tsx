// Type the VIN with live validation; a failed check digit warns but doesn't block (CLAUDE.md §6.2).
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { searchHelp } from '@/core/models/searchCars';
import { checkVin } from '@/core/vin/vin';
import { AppText } from '@/design/components/AppText';
import { FormScroll } from '@/design/components/FormScroll';
import { Button } from '@/design/components/Button';
import { VinField } from '@/design/components/VinField';
import { space } from '@/design/tokens';
import { track } from '@/analytics/analytics';
import { router } from '@/navigation';

export default function TypeVin() {
  const params = useLocalSearchParams<{ vin?: string; from?: 'photo' | 'sample' }>();
  const [vin, setVin] = useState(params.vin ?? '');
  const check = checkVin(vin);
  // Said only once they stop typing: the first characters of a VIN can look like a plate too.
  const [stopped, setStopped] = useState(false);
  const plate = stopped && check.problem === 'too_short' && searchHelp(vin) === 'plate';
  const lookUp = () => {
    if (!check.checkDigitOk) track('vin_check_digit_failed', {});
    router.push({ pathname: '/add/confirm', params: { vin: check.vin, method: params.from ? 'vin_photo' : 'vin_typed' } });
  };

  return (
    <FormScroll contentContainerStyle={styles.content}>
      <AppText variant="title">Type the VIN</AppText>
      <AppText tone="muted">
        It’s on the driver’s door-jamb sticker and at the base of the windshield (driver side). It’s also on the title and the listing.
      </AppText>
      {params.from ? (
        <AppText variant="label" tone={params.from === 'sample' ? 'caution' : 'brand'}>
          {params.from === 'sample'
            ? 'Sample VIN: reading photos needs our server, which isn’t switched on yet.'
            : 'Read by AI from your photo (then deleted). Check every character against the sticker before you look it up.'}
        </AppText>
      ) : null}
      <VinField
        value={vin}
        onChange={(v) => {
          setVin(v);
          setStopped(false);
        }}
        onBlur={() => setStopped(true)}
        autoFocus={!params.from}
        onSubmit={() => check.problem === null && lookUp()}
      />
      {plate ? (
        <>
          <AppText variant="label" tone="caution">
            That looks like a license plate. We can’t look a car up by its plate: type the VIN, or pick the make and model.
          </AppText>
          <Button label="Pick make and model" icon="list-outline" kind="secondary" onPress={() => router.replace('/add/model')} />
        </>
      ) : null}
      <Button label="Look it up" icon="search" disabled={check.problem !== null} onPress={lookUp} />
    </FormScroll>
  );
}

const styles = StyleSheet.create({ content: { padding: space.xl, gap: space.lg } });
