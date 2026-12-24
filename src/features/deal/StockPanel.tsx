// A dealer's stock at the top of the garage: cars, money in them, profit this month and the one waiting the longest.
import { StyleSheet, View } from 'react-native';

import type { Stock } from '@/core/deal/deal';
import { plural, tr } from '@/core/i18n/i18n';
import { money, signedMoney } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { space, useTheme } from '@/design/tokens';

const NIGHT_GO = '#4ADE80';
const NIGHT_STOP = '#FF6B6B';

export function StockPanel({ stock, oldestName }: { stock: Stock; oldestName: string | null }) {
  const t = useTheme();
  const p = stock.profitThisMonth;
  const known = stock.soldThisMonth > stock.profitMissing;
  const cells = [
    // Without any price paid there's no sum to show yet, only how many cars.
    stock.money > 0
      ? { label: plural(stock.count, 'in 1 car in stock', 'in {n} cars in stock'), value: money(stock.money), color: t.onNight }
      : { label: tr(stock.count === 1 ? 'car in stock' : 'cars in stock'), value: String(stock.count), color: t.onNight },
    {
      label: tr('profit this month'),
      value: known ? signedMoney(p) : '–',
      color: !known ? t.onNightMuted : p < 0 ? NIGHT_STOP : p > 0 ? NIGHT_GO : t.onNight,
    },
  ];
  const notes = [
    stock.soldThisYear > stock.soldThisMonth - stock.profitMissing
      ? tr('Last 12 months: {cars}, {profit}', {
          cars: plural(stock.soldThisYear, '1 car sold', '{n} cars sold', '{n} de mașini vândute'),
          profit: signedMoney(stock.profitThisYear),
        })
      : null,
    stock.oldest?.days && oldestName && stock.count > 1
      ? tr('Longest in stock: {car}, {days}', {
          car: oldestName,
          days: plural(stock.oldest.days, '1 day', '{n} days', '{n} de zile'),
        })
      : null,
    stock.unpriced
      ? plural(
          stock.unpriced,
          '1 car without the price you paid',
          '{n} cars without the price you paid',
          '{n} de mașini fără prețul plătit',
        )
      : null,
  ].filter((x) => x !== null);
  return (
    <View style={styles.wrap}>
      <View style={styles.cells}>
        {cells.map((c) => (
          <View key={c.label} style={styles.cell} accessible accessibilityLabel={`${c.value} ${c.label}`}>
            <AppText variant="number" raw numberOfLines={1} adjustsFontSizeToFit style={{ color: c.color }}>
              {c.value}
            </AppText>
            <AppText variant="caption" tone="onNightMuted" raw>
              {c.label}
            </AppText>
          </View>
        ))}
      </View>
      {notes.map((n) => (
        <AppText key={n} variant="caption" tone="onNightMuted" raw>
          {n}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs, marginTop: space.sm },
  cells: { flexDirection: 'row', gap: space.md, marginBottom: space.xs },
  cell: { flexGrow: 1, flexShrink: 1, flexBasis: 0, gap: 2 },
});
