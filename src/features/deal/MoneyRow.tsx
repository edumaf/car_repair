// A car's money in one row (car report): the number that matters now, and the way into its money screen.
import type { CarRecord } from '@/db/carsRepository';
import { dealOf } from '@/core/deal/deal';
import { money, signedMoney } from '@/core/region';
import { tr } from '@/core/i18n/i18n';
import { AppText } from '@/design/components/AppText';
import { Row } from '@/design/components/Row';
import { useCosts } from '@/hooks/useCosts';

export function MoneyRow({ car, onPress }: { car: CarRecord; onPress: () => void }) {
  const { costs } = useCosts(car.id);
  const d = dealOf(car, costs);
  const shown =
    d.profit !== null
      ? { text: tr(d.profit < 0 ? 'Loss' : 'Profit'), value: signedMoney(d.profit), tone: d.profit < 0 ? 'stop' : 'go' }
      : d.expected !== null
        ? { text: tr('Expected profit'), value: signedMoney(d.expected), tone: d.expected < 0 ? 'stop' : 'go' }
        : d.payAtMost !== null
          ? { text: tr('The most you can pay'), value: money(d.payAtMost), tone: 'ink' }
          : d.invested !== null
            ? { text: tr('In this car so far'), value: money(d.invested), tone: 'ink' }
            : null;
  return (
    <Row
      icon="wallet-outline"
      title={!shown && d.stage === 'looking' ? 'Buying it to resell?' : 'Money'}
      subtitle={
        shown?.text ?? (d.stage === 'looking' ? 'See the most you can pay for the profit you want' : 'What you paid, costs and profit')
      }
      right={
        shown ? (
          <AppText variant="heading" raw tone={shown.tone as 'go' | 'stop' | 'ink'}>
            {shown.value}
          </AppText>
        ) : undefined
      }
      value={shown?.value}
      onPress={onPress}
    />
  );
}
