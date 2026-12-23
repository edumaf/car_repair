// "I bought it" / "I sold it": a price and a day, saved together. Opens at the end of a page and scrolls itself in view.
import { type RefObject, type ComponentRef, useRef, useState } from 'react';
import { type ScrollView, View } from 'react-native';

import { today } from '@/core/deal/day';
import { tr } from '@/core/i18n/i18n';
import { parseNumber } from '@/core/parseNumber';
import { currencyAffix, exampleAmount } from '@/core/region';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { DayField } from '@/design/components/DayField';
import { TextField } from '@/design/components/TextField';
import { space } from '@/design/tokens';
import { useRegion } from '@/hooks/useRegion';

const LABELS = {
  buy: { price: 'I paid', day: 'Bought on' },
  sell: { price: 'Sold for', day: 'Sold on' },
} as const;

export function DealForm({
  kind,
  start,
  notBefore,
  scroller,
  onSave,
  onCancel,
}: {
  kind: keyof typeof LABELS;
  /** The price it starts with (the asking price, the price wanted). */
  start: number | null;
  /** A car isn't sold before it was bought. */
  notBefore?: string | null;
  scroller: RefObject<ComponentRef<typeof ScrollView> | null>;
  onSave: (price: number, day: string) => void;
  onCancel: () => void;
}) {
  const region = useRegion();
  const [price, setPrice] = useState(start === null ? '' : String(start));
  const [day, setDay] = useState(today());
  const shown = useRef(false);
  const value = parseNumber(price);
  return (
    <View
      onLayout={() => {
        if (shown.current) return;
        shown.current = true;
        scroller.current?.scrollToEnd({ animated: true });
      }}>
      <Card style={{ gap: space.md }}>
        <TextField
          label={LABELS[kind].price}
          {...currencyAffix(region)}
          keyboardType="number-pad"
          value={price}
          onChangeText={setPrice}
          placeholder={tr('e.g. {n}', { n: exampleAmount(region === 'us' ? 14500 : 7800, region) })}
        />
        <DayField label={LABELS[kind].day} value={day} min={notBefore} onChange={setDay} />
        <Button label="Save" icon="checkmark" disabled={value === null} onPress={() => onSave(value!, day)} />
        <Button label="Cancel" kind="ghost" onPress={onCancel} />
      </Card>
    </View>
  );
}
