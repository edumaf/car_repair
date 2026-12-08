// Building blocks of the parts guide: car hero, gearbox question, category tiles, brand cards, tier meter, notes.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { PartBrand, PartFitting } from '@/core/data/partsSchema';
import { plural, tr } from '@/core/i18n/i18n';
import { TIER_LEVEL, type Gearbox, type PartsCar, type ShownCategory } from '@/core/parts/parts';
import { partsCarTitle } from '@/core/parts/parts';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { powertrainLabel } from '@/core/vehicle/labels';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { CarArt } from '@/design/components/CarArt';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { NightPanel } from '@/design/components/NightPanel';
import { minTouch, radius, space, useTheme, type SignalColor } from '@/design/tokens';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Under every parts screen (data drafted by AI, see data/parts.json _meta). */
export const PARTS_DISCLAIMER =
  'A guide drafted from public tests and buying guides, not a recommendation for your exact car. Brands change their ranges; prices vary by shop.';

const PT_ICON = { gas: 'flame', diesel: 'water', hybrid: 'leaf', ev: 'flash' } as const;

/** Night panel with the car drawing: whose parts these are, with a way to pick another car. */
export function PartsHero({ car, onChangeCar }: { car: PartsCar; onChangeCar?: () => void }) {
  const t = useTheme();
  const details = [car.generation, car.engine].filter(Boolean).join(' · ');
  return (
    <NightPanel style={styles.hero}>
      <View style={styles.heroTop}>
        <View style={{ flex: 1, gap: space.xs }}>
          <AppText variant="overline" tone="lane">
            Your car
          </AppText>
          <AppText variant="display" tone="onNight" accessibilityRole="header">
            {partsCarTitle(car)}
          </AppText>
          {details ? <AppText tone="onNightMuted">{details}</AppText> : null}
        </View>
        <CarArt kind={bodyKind(car.body)} width={110} color={t.onNight} style={{ marginTop: space.sm }} />
      </View>
      <View style={styles.heroBottom}>
        <View style={[styles.pill, { backgroundColor: t.nightRaised }]}>
          <Ionicons name={PT_ICON[car.powertrain]} size={13} color={t.lane} />
          <AppText variant="overline" tone="lane">
            {powertrainLabel(car.powertrain)}
          </AppText>
        </View>
        {onChangeCar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Change car')}
            onPress={onChangeCar}
            hitSlop={8}
            style={({ pressed }) => [styles.change, pressed && { opacity: 0.7 }]}>
            <Ionicons name="swap-horizontal" size={16} color={t.lane} />
            <AppText variant="label" tone="lane">
              Change car
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </NightPanel>
  );
}

const GEARBOX_CHOICES = [
  { value: 'manual', label: 'Manual' },
  { value: 'automatic', label: 'Automatic' },
  { value: 'unsure', label: 'Not sure' },
] as const;

/** Manual / Automatic: decides whether the clutch shows (owner rule: no clutch on automatics).
 *  Hybrids are almost all automatic, so they get no "Not sure" (they start on Automatic). */
export function GearboxChips({
  value,
  onChange,
  allowUnsure = true,
}: {
  value: Gearbox;
  onChange: (g: Gearbox) => void;
  allowUnsure?: boolean;
}) {
  const choices = allowUnsure ? GEARBOX_CHOICES : GEARBOX_CHOICES.filter((c) => c.value !== 'unsure');
  return (
    <ChoiceChips
      label="Gearbox"
      choices={choices}
      value={value ?? 'unsure'}
      onChange={(v) => onChange(v === 'unsure' ? null : v)}
    />
  );
}

/** The tile line: the category blurb, or only the types that apply when some were left out, without their
 *  "(…)" details so they fit ("Standard · EFB · AGM", "Cabin filter"). */
export const categoryBlurb = (c: ShownCategory): string =>
  c.partial
    ? c.purposes
        .map((p) => tr(p.title).replace(/\s*\(.*?\)/g, ''))
        .join(' · ')
    : tr(c.blurb);

const FITTING_TAG: Record<PartFitting, { label: string; icon: IconName; color: SignalColor } | null> = {
  mechanic: { label: 'Mechanic fits', icon: 'construct', color: 'warn' },
  pro: { label: 'Garage job', icon: 'build', color: 'slate' },
  diy: { label: 'DIY', icon: 'hand-left', color: 'go' },
};

/** A tile in the 2-column category grid. */
export function CategoryTile({ category, onPress }: { category: ShownCategory; onPress: () => void }) {
  const t = useTheme();
  const tag = FITTING_TAG[category.fitting];
  const n = category.purposes.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[tr(category.title), categoryBlurb(category), category.manualOnly ? tr('Manual gearbox only') : null]
        .filter(Boolean)
        .join('. ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: pressed ? t.sunken : t.surface, borderColor: t.border },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}>
      <View style={styles.tileHead}>
        <View style={[styles.tileIcon, { backgroundColor: t.tint.brand }]}>
          <Ionicons name={category.icon as IconName} size={24} color={t.brand} />
        </View>
        <AppText variant="caption" tone="faint">
          {plural(n, '1 type', '{n} types')}
        </AppText>
      </View>
      <AppText variant="heading" numberOfLines={2}>
        {category.title}
      </AppText>
      <AppText variant="caption" tone="muted" numberOfLines={2} style={{ flexGrow: 1 }}>
        {categoryBlurb(category)}
      </AppText>
      <View style={styles.tileTags}>
        {category.manualOnly ? <MiniTag label="Manual only" icon="cog" color="slate" /> : null}
        {category.condition ? <MiniTag label="If fitted" icon="help-circle" color="slate" /> : null}
        {tag && category.fitting !== 'diy' ? <MiniTag label={tag.label} icon={tag.icon} color={tag.color} /> : null}
      </View>
    </Pressable>
  );
}

function MiniTag({ label, icon, color }: { label: string; icon: IconName; color: SignalColor }) {
  const t = useTheme();
  const fg = color === 'caution' && t.scheme === 'light' ? '#B45309' : t[color];
  return (
    <View style={[styles.miniTag, { backgroundColor: t.tint[color] }]}>
      <Ionicons name={icon} size={11} color={fg} />
      <AppText variant="overline" style={{ color: fg, fontSize: 10, flexShrink: 1 }}>
        {label}
      </AppText>
    </View>
  );
}

const TIER_LABELS: Record<PartBrand['tier'], string> = { budget: 'Budget', mid: 'Mid-range', premium: 'Premium' };

/** "€€○ Mid-range": price level in the region's currency sign (dots where there's none). Not a price. */
export function TierMeter({ tier, symbol }: { tier: PartBrand['tier']; symbol: string }) {
  const t = useTheme();
  const level = TIER_LEVEL[tier];
  return (
    <View style={styles.tier} accessible accessibilityLabel={tr('Price level: {tier}', { tier: tr(TIER_LABELS[tier]) })}>
      <View style={styles.tierMarks}>
        {[1, 2, 3].map((i) =>
          symbol ? (
            <AppText key={i} variant="bodyStrong" style={{ color: i <= level ? t.ink : t.faint, opacity: i <= level ? 1 : 0.45 }}>
              {symbol}
            </AppText>
          ) : (
            <View key={i} style={[styles.tierDot, { backgroundColor: i <= level ? t.ink : t.border }]} />
          ),
        )}
      </View>
      <AppText variant="caption" tone="muted">
        {TIER_LABELS[tier]}
      </AppText>
    </View>
  );
}

/** One brand / product line with what it's known for and its price level. */
export function BrandCard({ brand, symbol }: { brand: PartBrand; symbol: string }) {
  const t = useTheme();
  return (
    <View style={[styles.brand, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.brandHead}>
        <View style={{ flex: 1 }}>
          {/* Brand and product names are never translated. */}
          <AppText variant="heading" raw>
            {brand.name}
          </AppText>
          {brand.line ? (
            <AppText variant="label" tone="brand" raw>
              {brand.line}
            </AppText>
          ) : null}
        </View>
        <TierMeter tier={brand.tier} symbol={symbol} />
      </View>
      <AppText tone="muted">{brand.known_for}</AppText>
    </View>
  );
}

/** A tinted note box (RAR approval, "have it fitted by a mechanic", "only if"…). */
export function NoteBox({ text, color, icon, strong }: { text: string; color: SignalColor; icon: IconName; strong?: string }) {
  const t = useTheme();
  const fg = color === 'caution' && t.scheme === 'light' ? '#B45309' : t[color];
  return (
    <View style={[styles.note, { backgroundColor: t.tint[color], borderColor: fg }]} accessible>
      <Ionicons name={icon} size={20} color={fg} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 2 }}>
        {strong ? <AppText variant="bodyStrong">{strong}</AppText> : null}
        <AppText variant="label">{text}</AppText>
      </View>
    </View>
  );
}

const FITTING_TEXTS: Record<PartFitting, { strong: string; text: string; color: SignalColor; icon: IconName }> = {
  mechanic: {
    strong: 'Have it fitted by a mechanic',
    text: 'This is a safety part. A mistake here can cost you your brakes or steering.',
    color: 'warn',
    icon: 'construct',
  },
  pro: {
    strong: 'Usually a job for a mechanic',
    text: 'It needs tools or know-how most owners don’t have.',
    color: 'slate',
    icon: 'build',
  },
  diy: {
    strong: 'Most owners can fit this',
    text: 'If you’re not sure, any garage does it quickly.',
    color: 'go',
    icon: 'hand-left',
  },
};

export function FittingNote({ fitting }: { fitting: PartFitting }) {
  const f = FITTING_TEXTS[fitting];
  return <NoteBox strong={f.strong} text={f.text} color={f.color} icon={f.icon} />;
}

/** "Check it fits your car" button with the shop name and the VIN advice. */
export function CheckFitsButton({ shopName, how, onPress }: { shopName: string; how: 'car_catalog' | 'search'; onPress: () => void }) {
  return (
    <View style={{ gap: space.xs }}>
      <Button label="Check it fits your car" icon="open-outline" onPress={onPress} />
      <AppText variant="caption" tone="muted" align="center">
        {how === 'car_catalog'
          ? tr('Opens {shop}’s catalogue for your car. Give the shop or your mechanic your VIN to get the exact part number.', {
              shop: shopName,
            })
          : tr('Opens a search on {shop}. Give the shop or your mechanic your VIN to get the exact part number.', { shop: shopName })}
      </AppText>
    </View>
  );
}

const ENTRY_ICONS: IconName[] = ['disc-outline', 'battery-charging-outline', 'water-outline', 'radio-button-on-outline', 'bulb-outline'];

/** The way in from the car report and the Diagnose tab: a bright card with a row of part icons. */
export function PartsEntryCard({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tr(title)}. ${tr(subtitle)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.entry,
        { backgroundColor: t.tint.brand, borderColor: t.brand },
        pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
      ]}>
      <View style={styles.entryIcons}>
        {ENTRY_ICONS.map((icon) => (
          <View key={icon} style={[styles.entryIcon, { backgroundColor: t.surface }]}>
            <Ionicons name={icon} size={18} color={t.brand} />
          </View>
        ))}
      </View>
      <View style={styles.entryText}>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="heading">{title}</AppText>
          <AppText variant="label" tone="muted">
            {subtitle}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={20} color={t.brand} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space.md },
  heroTop: { flexDirection: 'row', gap: space.md },
  heroBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  change: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: minTouch, paddingHorizontal: space.xs },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 168,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.md,
    gap: space.xs,
  },
  tileHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: space.xs },
  tileIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tileTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  miniTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  tier: { alignItems: 'flex-end', gap: 2 },
  tierMarks: { flexDirection: 'row', alignItems: 'center', gap: 1 },
  tierDot: { width: 9, height: 9, borderRadius: 5, marginLeft: 3 },
  brand: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.sm },
  brandHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  note: { flexDirection: 'row', gap: space.sm, borderRadius: radius.md, borderLeftWidth: 4, padding: space.md },
  entry: { borderWidth: 1.5, borderRadius: radius.md, padding: space.lg, gap: space.md },
  entryIcons: { flexDirection: 'row', gap: space.xs },
  entryIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  entryText: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
