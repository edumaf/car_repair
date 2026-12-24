// Paywall (CLAUDE.md §9). The 30-day pass is pre-selected. Real purchases arrive with RevenueCat in the dev build;
// until then this screen explains that and, in dev builds, offers the "simulate premium" switch.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { nextFreeDay, paywallHeadline, type PaywallPlacement } from '@/core/limits';
import { formatDate } from '@/core/region';
import { PRIVACY_URL, TERMS_URL } from '@/core/legal';
import { saveFlag } from '@/db/db';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { RoadScene } from '@/design/components/RoadScene';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { tr } from '@/core/i18n/i18n';
import { track } from '@/analytics/analytics';
import { useSide } from '@/hooks/useSide';
import { router } from '@/navigation';

const PLANS = [
  {
    id: 'car_hunt_pass_30d',
    title: '30-day Car Hunt Pass',
    price: '$14.99',
    detail: 'Everything in Premium for 30 days',
    // Never "most popular": nobody has bought anything yet.
    badge: 'One payment, no subscription',
  },
  {
    id: 'pro_annual',
    title: 'Pro, yearly',
    get price() {
      return tr('{price} / year', { price: '$39.99' });
    },
    detail: 'For checking many cars. Renews yearly; cancel anytime.',
    badge: null,
  },
] as const;

// Short enough for one line each, so the whole paywall fits on one screen without scrolling (owner, 2026-12-20).
const BENEFITS = [
  { icon: 'clipboard-outline', text: 'Unlimited inspections, up to 60 AI photos a day' },
  { icon: 'pricetag-outline', text: 'Price check and side-by-side compare' },
  { icon: 'images-outline', text: 'Screenshots of ads checked for warning signs' },
  { icon: 'share-outline', text: 'Share cards without the “Free check” mark' },
] as const;

/** Why they see this page, and when the next free check is: nobody should think the free plan is over for good. */
function reasonFor(placement: PaywallPlacement, freeCar: string | undefined): string {
  const date = formatDate(nextFreeDay(new Date()).getTime());
  if (placement === 'second_inspection')
    return freeCar
      ? tr('Free again on {date}. This month’s check: {car}.', { car: freeCar, date })
      : tr('You’ve used this month’s free check. Free again on {date}.', { date });
  if (placement === 'photo_limit') return tr('You’ve used this month’s 10 free AI photos. 10 new ones: {date}.', { date });
  if (placement === 'premium_feature') return tr('This is a Premium feature.');
  return tr('One car a month is free. Premium is for more.');
}

export default function Paywall() {
  const t = useTheme();
  const { placement = 'first_report', freeCar } = useLocalSearchParams<{ placement?: PaywallPlacement; freeCar?: string }>();
  const reason = reasonFor(placement as PaywallPlacement, freeCar);
  const [plan, setPlan] = useState<(typeof PLANS)[number]['id']>('car_hunt_pass_30d');
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  // iPhone SE / mini size or big text: no road, tighter spacing, so it still fits without scrolling.
  const compact = height < 760 || fontScale > 1.2;
  const roomy = height >= 880 && fontScale <= 1.1;
  const side = useSide();

  useEffect(() => track('paywall_shown', { placement }), [placement]);

  const buy = () => {
    track('purchase_started', { product: plan });
    if (__DEV__) {
      showAlert(
        'Purchases come with the test build',
        'In Expo Go, purchases can’t run. Turn on simulated Premium to try Premium features?',
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Simulate Premium',
            onPress: async () => {
              await saveFlag('simulatePremium', true);
              track('purchase_completed', { product: plan });
              router.back();
            },
          },
        ],
      );
    } else {
      showAlert('Not available yet', 'Purchases will be available soon.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style="light" />
      {/* Fits on one screen at normal text sizes (small phones drop the road); scrolls only with very large text. */}
      <ScrollView contentContainerStyle={styles.scroll} bounces={false} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: t.night, paddingTop: Math.max(insets.top, space.sm) }]}>
          <View style={styles.heroTop}>
            <AppText variant="overline" tone="lane" style={{ flex: 1 }} numberOfLines={2}>
              {reason}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Close')}
              onPress={() => router.back()}
              style={styles.close}
              hitSlop={10}>
              <Ionicons name="close" size={28} color={t.onNight} />
            </Pressable>
          </View>
          <AppText
            variant="hero"
            tone="onNight"
            accessibilityRole="header"
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[styles.headline, compact && styles.headlineCompact]}>
            {paywallHeadline(side)}
          </AppText>
          {compact ? null : <RoadScene hero="suv" heroWidth={roomy ? 120 : 88} height={roomy ? 84 : 52} />}
        </View>
        <View style={[styles.content, compact && styles.contentCompact, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <View style={compact ? styles.benefitsCompact : roomy ? styles.benefitsRoomy : styles.benefits}>
            {BENEFITS.map((b) => (
              <View key={b.text} style={styles.benefit}>
                <View
                  style={[
                    styles.benefitIcon,
                    compact && styles.benefitIconCompact,
                    roomy && styles.benefitIconRoomy,
                    { backgroundColor: t.night },
                  ]}>
                  <Ionicons name={b.icon} size={roomy ? 20 : 15} color={t.lane} />
                </View>
                <AppText variant={roomy ? 'bodyStrong' : 'label'} style={{ flex: 1 }}>
                  {b.text}
                </AppText>
              </View>
            ))}
          </View>
          <View style={compact ? styles.buyCompact : styles.buy}>
            <View style={styles.plans}>
              {PLANS.map((p) => {
                const on = plan === p.id;
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${tr(p.title)}, ${p.price}. ${tr(p.detail)}`}
                    onPress={() => setPlan(p.id)}
                    style={[
                      styles.plan,
                      compact && styles.planCompact,
                      { borderColor: on ? t.brand : t.border, backgroundColor: on ? t.tint.brand : t.surface },
                    ]}>
                    <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? t.brand : t.faint} />
                    <View style={{ flex: 1, gap: 1 }}>
                      <View style={styles.planHead}>
                        <AppText variant="heading" style={{ flex: 1 }}>
                          {p.title}
                        </AppText>
                        <AppText variant="bodyStrong">{p.price}</AppText>
                      </View>
                      {/* Never cut: the renewal terms must be readable in full. */}
                      <AppText variant="caption" tone="muted">
                        {p.detail}
                      </AppText>
                    </View>
                    {p.badge ? (
                      <View style={[styles.badge, { backgroundColor: t.fill.brand }]}>
                        <AppText variant="overline" maxFontSizeMultiplier={1.1} style={{ color: t.onBrand }}>
                          {p.badge}
                        </AppText>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.bottom}>
              <AppText variant="caption" tone="muted" align="center">
                No subscription on the pass. It simply ends after 30 days.
              </AppText>
              <Button label="Continue" icon="arrow-forward" onPress={buy} />
              <Pressable
                accessibilityRole="button"
                onPress={() => showAlert('Nothing to restore yet', 'Purchases arrive with the test build.')}
                style={styles.restore}
                hitSlop={6}>
                <AppText variant="label" tone="brand">
                  Restore purchases
                </AppText>
              </Pressable>
              {PRIVACY_URL && TERMS_URL ? (
                <View style={styles.legal}>
                  {[
                    ['Terms of use', TERMS_URL],
                    ['Privacy policy', PRIVACY_URL],
                  ].map(([label, url]) => (
                    <Pressable
                      key={label}
                      accessibilityRole="link"
                      onPress={() => Linking.openURL(url).catch(() => undefined)}
                      hitSlop={10}>
                      <AppText variant="caption" tone="muted" style={{ textDecorationLine: 'underline' }}>
                        {label}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              {__DEV__ ? (
                <AppText variant="caption" tone="faint" align="center">
                  Prices are examples until the store products exist.
                </AppText>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  hero: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, overflow: 'hidden', paddingBottom: space.xs },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.xl },
  close: { padding: space.md, minHeight: minTouch, minWidth: minTouch, alignItems: 'center', justifyContent: 'center' },
  headline: { fontSize: 34, lineHeight: 36, paddingHorizontal: space.xl, paddingBottom: space.sm },
  headlineCompact: { fontSize: 28, lineHeight: 30, paddingBottom: space.md },
  content: { flex: 1, paddingHorizontal: space.xl, paddingTop: space.md, gap: space.lg, justifyContent: 'space-between' },
  contentCompact: { paddingTop: space.md, gap: space.md },
  benefits: { gap: 6 },
  benefitsCompact: { gap: space.xxs },
  // Tall phones: the list fills the space instead of leaving a hole in the middle of the screen.
  benefitsRoomy: { flexGrow: 1, maxHeight: 290, justifyContent: 'space-evenly' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  benefitIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  benefitIconCompact: { width: 24, height: 24, borderRadius: 12 },
  benefitIconRoomy: { width: 40, height: 40, borderRadius: 12 },
  plans: { gap: space.md, paddingTop: space.sm },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  planCompact: { paddingVertical: space.sm },
  planHead: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  badge: { position: 'absolute', top: -10, right: space.lg, paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill },
  buy: { gap: space.lg },
  buyCompact: { gap: space.sm },
  bottom: { gap: space.sm },
  legal: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, paddingBottom: space.sm },
  restore: { alignSelf: 'center', minHeight: minTouch, justifyContent: 'center', paddingHorizontal: space.lg },
});
