// One part category for one car: pick what it's for (purpose), see well-known brands from budget to premium, the
// notes that matter (RAR, fitting), and open the region's parts shop to check what fits. Fitment is never guessed.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { type ComponentProps, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/analytics/analytics';
import { plural, tr } from '@/core/i18n/i18n';
import { partsCarTitle, partsForCar, TIER_LEVEL } from '@/core/parts/parts';
import { shopLink } from '@/core/parts/shops';
import { currencySymbol } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { LoadingState } from '@/design/components/States';
import { radius, space, useTheme } from '@/design/tokens';
import { BrandCard, CheckFitsButton, FittingNote, NoteBox, PARTS_DISCLAIMER } from '@/features/parts/PartsUi';
import { usePartsCar, type PartsRouteParams } from '@/features/parts/usePartsCar';
import { useRegion } from '@/hooks/useRegion';

type IconName = ComponentProps<typeof Ionicons>['name'];

export default function PartsCategory() {
  const t = useTheme();
  const p = useLocalSearchParams<PartsRouteParams & { category: string }>();
  const region = useRegion();
  const { car, loading, gearbox } = usePartsCar(p);
  const [purposeId, setPurposeId] = useState<string | null>(null);

  // Category id only: no VIN, no car, no free text (CLAUDE.md §14).
  useEffect(() => {
    if (p.category) track('parts_viewed', { category: p.category });
  }, [p.category]);

  if (loading) return <LoadingState label="Opening…" />;
  const shown = car ? partsForCar(car, region, gearbox).find((c) => c.id === p.category) : undefined;
  if (!car || !shown)
    return (
      <View style={[styles.content, { flex: 1, backgroundColor: t.bg, justifyContent: 'center' }]}>
        <Stack.Screen options={{ title: '' }} />
        <AppText variant="title" align="center">
          Not for this car
        </AppText>
        <AppText tone="muted" align="center">
          This part doesn’t apply to the car you picked.
        </AppText>
        <Button label="Back to parts" kind="secondary" onPress={() => router.back()} />
      </View>
    );

  const purpose = shown.purposes.find((x) => x.id === purposeId) ?? shown.purposes[0];
  // Budget first, premium last (stable: keeps the data's order within a tier).
  const brands = [...purpose.brands].sort((a, b) => TIER_LEVEL[a.tier] - TIER_LEVEL[b.tier]);
  const symbol = currencySymbol(region);
  const link = shopLink(car, { term: purpose.shopTerm, byCar: shown.byCar, byEngine: shown.byEngine }, region);
  const openShop = () => {
    track('parts_shop_opened', { category: shown.id });
    Linking.openURL(link.url).catch(() => {});
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Stack.Screen options={{ title: tr(shown.title) }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <View style={[styles.icon, { backgroundColor: t.tint.brand }]}>
            <Ionicons name={shown.icon as IconName} size={30} color={t.brand} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="display" accessibilityRole="header">
              {shown.title}
            </AppText>
            <AppText tone="muted">{shown.byCar ? partsCarTitle(car) : tr('Any car: it goes by size')}</AppText>
          </View>
        </View>
        {shown.partial ? null : <AppText>{shown.blurb}</AppText>}

        {shown.condition ? <NoteBox text={shown.condition} color="caution" icon="help-circle" /> : null}
        {shown.manualOnly ? (
          <NoteBox
            text="Only cars with a manual gearbox (a clutch pedal) have this. Automatics don’t."
            color="slate"
            icon="cog"
          />
        ) : null}

        {shown.purposes.length > 1 ? (
          <ChoiceChips
            label="What do you need?"
            choices={shown.purposes.map((x) => ({ value: x.id, label: x.title }))}
            value={purpose.id}
            onChange={setPurposeId}
          />
        ) : null}

        <View style={[styles.purpose, { borderColor: t.border, backgroundColor: t.surface }]}>
          <AppText variant="heading">{purpose.title}</AppText>
          <AppText tone="muted">{purpose.summary}</AppText>
        </View>

        {purpose.notes.map((n) => (
          <NoteBox key={n} text={n} color="warn" icon="alert-circle" />
        ))}

        <View style={styles.brandsHead}>
          <AppText variant="overline" tone="muted">
            {plural(brands.length, '1 well-known brand', '{n} well-known brands')}
          </AppText>
          <AppText variant="caption" tone="faint">
            Budget → Premium
          </AppText>
        </View>
        <View style={{ gap: space.sm }}>
          {brands.map((b) => (
            <BrandCard key={`${b.name}|${b.line ?? ''}`} brand={b} symbol={symbol} />
          ))}
        </View>

        <FittingNote fitting={purpose.fitting} />

        {shown.notes.length ? (
          <Card>
            <AppText variant="heading">Good to know</AppText>
            {shown.notes.map((n) => (
              <View key={n} style={styles.bullet}>
                <Ionicons name="information-circle-outline" size={18} color={t.brand} style={{ marginTop: 2 }} />
                <AppText variant="label" style={{ flex: 1 }}>
                  {n}
                </AppText>
              </View>
            ))}
          </Card>
        ) : null}

        <AppText variant="caption" tone="muted">
          We don’t sell parts and earn nothing from these brands.
        </AppText>
        <AppText variant="caption" tone="muted">
          {PARTS_DISCLAIMER}
        </AppText>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={[styles.cta, { backgroundColor: t.surface, borderTopColor: t.border }]}>
        <CheckFitsButton shopName={link.shop.name} how={link.shop.how} onPress={openShop} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxxl },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  purpose: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  brandsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: space.sm },
  bullet: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  cta: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
