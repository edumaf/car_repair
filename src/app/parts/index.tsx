// "Parts for each car" (owner decision 2026-12-07): the part categories that apply to this car, as a grid.
// The car is a saved car (?carId=) or one picked make → model → engine → year (route params; nothing is saved).
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { partsCarToParams } from '@/core/parts/params';
import { asksGearbox, defaultGearbox, partsForCar } from '@/core/parts/parts';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { ErrorState, LoadingState } from '@/design/components/States';
import { radius, space, useTheme } from '@/design/tokens';
import { CategoryTile, GearboxChips, PARTS_DISCLAIMER, PartsHero } from '@/features/parts/PartsUi';
import { usePartsCar, type PartsRouteParams } from '@/features/parts/usePartsCar';
import { useRegion } from '@/hooks/useRegion';
import { router } from '@/navigation';

export default function PartsHome() {
  const t = useTheme();
  const p = useLocalSearchParams<PartsRouteParams>();
  const region = useRegion();
  const { car, loading, gearbox, setGearbox } = usePartsCar(p);

  // "Change car" swaps this screen for the picker, which swaps itself back for the new car's parts (Back still
  // goes to wherever the parts guide was opened from).
  const pickCar = () => router.replace({ pathname: '/add/model', params: { for: 'parts' } });

  if (loading) return <LoadingState label="Opening…" />;
  if (!car)
    return (
      <View style={[styles.content, { flex: 1, backgroundColor: t.bg, justifyContent: 'center' }]}>
        <ErrorState title="Car not found" message="Pick the car again to see its parts." />
        <Button label="Pick a car" onPress={pickCar} />
      </View>
    );

  const categories = partsForCar(car, region, gearbox);
  const open = (category: string) =>
    router.push({
      pathname: '/parts/[category]',
      params: { category, ...(p.carId ? { carId: p.carId } : partsCarToParams(car)) },
    });

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <PartsHero car={car} onChangeCar={pickCar} />
      {asksGearbox(car.powertrain) ? (
        <GearboxChips
          value={gearbox ?? defaultGearbox(car.powertrain)}
          onChange={setGearbox}
          allowUnsure={car.powertrain !== 'hybrid'}
        />
      ) : null}
      <View style={styles.sectionHead}>
        <AppText variant="title">Pick a part</AppText>
        <AppText variant="label" tone="muted">
          Well-known brands for each job, from budget to premium. Only what applies to this car.
        </AppText>
      </View>
      <View style={styles.grid}>
        {categories.map((c) => (
          <CategoryTile key={c.id} category={c} onPress={() => open(c.id)} />
        ))}
      </View>
      <View style={[styles.trust, { backgroundColor: t.surface, borderColor: t.border }]}>
        <View style={styles.trustRow}>
          <Ionicons name="shield-checkmark-outline" size={20} color={t.go} />
          <AppText variant="label" style={{ flex: 1 }}>
            We don’t sell parts and earn nothing from these brands.
          </AppText>
        </View>
        <View style={styles.trustRow}>
          <Ionicons name="barcode-outline" size={20} color={t.brand} />
          <AppText variant="label" style={{ flex: 1 }}>
            Whether a part fits your car is never guessed by the app or AI. Give the parts shop or your mechanic your VIN
            to get the exact part number.
          </AppText>
        </View>
        <View style={styles.trustRow}>
          <Ionicons name="construct-outline" size={20} color={t.warn} />
          <AppText variant="label" style={{ flex: 1 }}>
            Brakes, steering, suspension and airbags: have them fitted by a mechanic.
          </AppText>
        </View>
      </View>
      <AppText variant="caption" tone="muted">
        {PARTS_DISCLAIMER}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxxl },
  sectionHead: { gap: space.xs, marginTop: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  trust: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.md },
  trustRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
});
