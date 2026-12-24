// The money in one car at a glance (dealers): the number that matters now, and where it comes from as one bar.
import { StyleSheet, View } from 'react-native';

import { priceWanted, type Deal } from '@/core/deal/deal';
import { plural, tr } from '@/core/i18n/i18n';
import { money, signedMoney } from '@/core/region';
import type { CarRecord } from '@/db/carsRepository';
import { AppText } from '@/design/components/AppText';
import { NightPanel } from '@/design/components/NightPanel';
import { space, useTheme } from '@/design/tokens';

// On the night panel, signal colors need a little more light than on white (same as the car report's lamps).
const NIGHT_GO = '#4ADE80';
const NIGHT_STOP = '#FF6B6B';
const PAID = 'rgba(244,247,251,0.55)';

/** How long a car has been in stock. */
export const daysText = (days: number) => (days ? plural(days, '1 day', '{n} days', '{n} de zile') : tr('bought today'));
export const boughtAgoText = (days: number) =>
  days ? plural(days, 'bought 1 day ago', 'bought {n} days ago', 'cumpărată acum {n} de zile') : tr('bought today');
export const soldInText = (days: number) => (days ? plural(days, 'in 1 day', 'in {n} days', 'în {n} de zile') : tr('the same day'));

/** The headline: a number, and what it means. */
function headline(
  car: CarRecord,
  d: Deal,
  walkAway: boolean,
): { top: string; value: string | null; text: string; tone: 'go' | 'stop' | 'plain' } {
  if (d.stage === 'sold') {
    const top = tr('Sold');
    if (d.profit === null)
      return { top, value: null, text: tr('Write down what you paid and what you got, to see the profit.'), tone: 'plain' };
    const in_ = d.days === null ? null : soldInText(d.days);
    const text = [tr(d.profit < 0 ? 'loss' : 'profit'), in_].filter(Boolean).join(' ');
    return { top, value: signedMoney(d.profit), text: d.margin ? `${text} · ${d.margin}%` : text, tone: d.profit < 0 ? 'stop' : 'go' };
  }
  if (d.stage === 'stock') {
    const top = [tr('Yours'), d.days === null ? null : daysText(d.days)].filter(Boolean).join(' · ');
    if (d.invested === null)
      return { top, value: null, text: tr('Write down what you paid for it. The rest is added up for you.'), tone: 'plain' };
    if (d.expected === null) return { top, value: money(d.invested), text: tr('in this car so far'), tone: 'plain' };
    return {
      top,
      value: signedMoney(d.expected),
      text: tr(d.expected < 0 ? 'loss if you sell it for {price}' : 'profit if you sell it for {price}', {
        price: money(priceWanted(car)!),
      }),
      tone: d.expected < 0 ? 'stop' : 'go',
    };
  }
  const top = tr('Before you buy');
  if (d.payAtMost === null)
    return { top, value: null, text: tr('What can you sell it for? Write it below and see the most you can pay.'), tone: 'plain' };
  if (d.payAtMost === 0)
    return {
      top,
      value: null,
      text: tr('Nothing is left to pay for the car: the costs and the profit you want add up to all you can sell it for.'),
      tone: 'stop',
    };
  const over = car.askingPrice === null ? null : car.askingPrice - d.payAtMost;
  // Never a green "the price fits" on a car the checks or its ad say to leave.
  if (walkAway)
    return { top, value: money(d.payAtMost), text: tr('is the most you can pay, but the verdict is “Walk away”.'), tone: 'stop' };
  if (!car.goalProfit)
    return {
      top,
      value: money(d.payAtMost),
      text: tr('At this price you earn nothing. Write below the profit you want.'),
      tone: over !== null && over > 0 ? 'stop' : 'plain',
    };
  return {
    top,
    value: money(d.payAtMost),
    text:
      over === null
        ? tr('is the most you can pay')
        : over > 0
          ? tr('is the most you can pay. They ask {over} more.', { over: money(over) })
          : tr('is the most you can pay. The asking price fits.'),
    tone: over === null ? 'plain' : over > 0 ? 'stop' : 'go',
  };
}

/** `walkAway`: what the verdict is now, from the answers and the ad (the one saved with the car may be older). */
export function MoneyPanel({ car, deal: d, walkAway }: { car: CarRecord; deal: Deal; walkAway: boolean }) {
  const t = useTheme();
  const h = headline(car, d, walkAway);
  const color = { go: NIGHT_GO, stop: NIGHT_STOP, plain: t.onNight }[h.tone];
  const result = d.profit ?? d.expected;
  // One bar for the selling price: what was paid, what was spent, what is left (nothing left when it's a loss).
  const paid = d.invested === null ? null : car.paidPrice;
  const parts =
    paid !== null
      ? [
          { id: 'paid', label: 'Paid', value: paid, shown: money(paid), color: PAID },
          { id: 'costs', label: 'Spent on it', value: d.costs, shown: money(d.costs), color: t.lane },
          ...(result !== null
            ? [
                {
                  id: 'left',
                  label: result < 0 ? 'Loss' : 'Profit',
                  value: Math.max(0, result),
                  shown: signedMoney(result),
                  color: result < 0 ? NIGHT_STOP : NIGHT_GO,
                },
              ]
            : []),
        ]
      : [];
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  return (
    <NightPanel style={styles.panel}>
      <AppText variant="overline" tone="lane" raw>
        {h.top}
      </AppText>
      {h.value ? (
        <AppText variant="hero" raw style={[styles.value, { color }]} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={1}>
          {h.value}
        </AppText>
      ) : null}
      <AppText tone={h.value ? 'onNightMuted' : 'onNight'} raw>
        {h.text}
      </AppText>
      {parts.length && total > 0 ? (
        <>
          <View style={styles.bar}>
            {parts
              .filter((p) => p.value > 0)
              .map((p) => (
                <View key={p.id} style={{ flex: Math.max(p.value / total, 0.02), backgroundColor: p.color, borderRadius: 3 }} />
              ))}
          </View>
          <View style={styles.legend}>
            {parts.map((p) => (
              <View key={p.id} style={styles.part} accessible accessibilityLabel={`${tr(p.label)}: ${p.shown}`}>
                <View style={styles.partHead}>
                  <View style={[styles.dot, { backgroundColor: p.color }]} />
                  <AppText variant="caption" tone="onNightMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {p.label}
                  </AppText>
                </View>
                <AppText variant="heading" tone="onNight" raw numberOfLines={1} adjustsFontSizeToFit>
                  {p.shown}
                </AppText>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </NightPanel>
  );
}

const styles = StyleSheet.create({
  panel: { gap: space.xs },
  value: { fontSize: 52, lineHeight: 56, fontVariant: ['tabular-nums'] },
  bar: { flexDirection: 'row', gap: 3, height: 12, marginTop: space.lg },
  legend: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
  part: { flex: 1, gap: 2 },
  partHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
