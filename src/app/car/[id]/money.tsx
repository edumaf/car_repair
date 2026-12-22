// The money in a car (owner, 2026-12-22), for people who buy and sell: the most to pay before buying, what was paid
// and spent, the price wanted, and the profit once it's sold. Only the user's own numbers; they never leave the phone.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { track } from '@/analytics/analytics';
import { today } from '@/core/deal/day';
import { COST_KIND_LABEL, COST_KINDS, dealOf, priceWanted, type Cost, type CostKind } from '@/core/deal/deal';
import { tr } from '@/core/i18n/i18n';
import { parseNumber } from '@/core/parseNumber';
import { currencyAffix, formatNumber, money, type Region } from '@/core/region';
import { carTitle, type CarPatch } from '@/db/carsRepository';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { DayField } from '@/design/components/DayField';
import { FormScroll } from '@/design/components/FormScroll';
import { Divider } from '@/design/components/Row';
import { SectionHead } from '@/design/components/SectionHead';
import { ErrorState, LoadingState } from '@/design/components/States';
import { TextField } from '@/design/components/TextField';
import { minTouch, space, useTheme } from '@/design/tokens';
import { MoneyField } from '@/features/deal/MoneyField';
import { MoneyPanel } from '@/features/deal/MoneyPanel';
import { useCar, useUpdateCar } from '@/hooks/useCars';
import { useCosts } from '@/hooks/useCosts';
import { useRegion } from '@/hooks/useRegion';

const example = (n: number, region: Region) => tr('e.g. {n}', { n: formatNumber(n, region) });

function CostsCard({ costs, onAdd, onRemove }: { costs: Cost[]; onAdd: (c: Omit<Cost, 'id'>) => void; onRemove: (id: string) => void }) {
  const t = useTheme();
  const region = useRegion();
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<CostKind>('repair');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const value = parseNumber(amount);
  const close = () => {
    setAdding(false);
    setAmount('');
    setNote('');
  };
  return (
    <Card>
      {costs.length === 0 && !adding ? (
        <AppText variant="label" tone="muted">
          Nothing yet. Repairs, parts, cleaning, papers, transport: write everything down, small things add up.
        </AppText>
      ) : null}
      {costs.map((c, i) => (
        <View key={c.id}>
          {i > 0 ? <Divider /> : null}
          <View style={styles.cost}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong">
                {c.note ? (
                  <AppText variant="bodyStrong" raw>
                    {c.note}
                  </AppText>
                ) : (
                  COST_KIND_LABEL[c.kind]
                )}
              </AppText>
              {c.note ? (
                <AppText variant="caption" tone="muted">
                  {COST_KIND_LABEL[c.kind]}
                </AppText>
              ) : null}
            </View>
            <AppText variant="bodyStrong" raw style={styles.tabular}>
              {money(c.amount, region)}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Remove {what}', { what: c.note ?? tr(COST_KIND_LABEL[c.kind]) })}
              onPress={() => onRemove(c.id)}
              hitSlop={4}
              style={styles.remove}>
              <Ionicons name="close" size={18} color={t.faint} />
            </Pressable>
          </View>
        </View>
      ))}
      {adding ? (
        <View style={{ gap: space.md }}>
          {costs.length ? <Divider /> : null}
          <ChoiceChips
            label="What was it for?"
            choices={COST_KINDS.map((k) => ({ value: k, label: COST_KIND_LABEL[k] }))}
            value={kind}
            onChange={setKind}
          />
          <TextField
            label="Amount"
            {...currencyAffix(region)}
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
            placeholder={example(150, region)}
          />
          <TextField label="Note (optional)" value={note} onChangeText={setNote} placeholder={tr('e.g. front brake pads')} />
          <Button
            label="Add"
            icon="add"
            disabled={!value}
            onPress={() => {
              onAdd({ kind, amount: value!, note: note.trim() || null });
              close();
            }}
          />
          <Button label="Cancel" kind="ghost" onPress={close} />
        </View>
      ) : (
        <Button label="Add a cost" icon="add" kind="secondary" onPress={() => setAdding(true)} />
      )}
    </Card>
  );
}

/** "I bought it" / "I sold it": a price and a day, saved together. */
function DealForm({
  priceLabel,
  dayLabel,
  action,
  start,
  onSave,
  onCancel,
}: {
  priceLabel: string;
  dayLabel: string;
  action: string;
  /** The price it starts with (the asking price, the price wanted). */
  start: number | null;
  onSave: (price: number, day: string) => void;
  onCancel: () => void;
}) {
  const region = useRegion();
  const [price, setPrice] = useState(start === null ? '' : String(start));
  const [day, setDay] = useState(today());
  const value = parseNumber(price);
  return (
    <Card style={{ gap: space.md }}>
      <TextField
        label={priceLabel}
        {...currencyAffix(region)}
        keyboardType="number-pad"
        value={price}
        onChangeText={setPrice}
        placeholder={example(region === 'us' ? 14500 : 7800, region)}
      />
      <DayField label={dayLabel} value={day} onChange={setDay} />
      <Button label={action} icon="checkmark" disabled={!value} onPress={() => onSave(value!, day)} />
      <Button label="Cancel" kind="ghost" onPress={onCancel} />
    </Card>
  );
}

export default function MoneyScreen() {
  const t = useTheme();
  const region = useRegion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const car = useCar(id);
  const update = useUpdateCar(id);
  const { isPending, costs, add, remove } = useCosts(id);
  const [form, setForm] = useState<'buy' | 'sell' | null>(null);

  if (car.isPending || isPending) return <LoadingState label="Loading…" />;
  if (!car.data) return <ErrorState title="Car not found" message="It may have been removed." />;
  const c = car.data;
  const deal = dealOf(c, costs);
  const looking = deal.stage === 'looking' || deal.stage === 'passed';
  const save = (patch: CarPatch) => update.mutate(patch);
  // What is entered, never how much (CLAUDE.md §14: no prices in analytics).
  const saved = (what: 'bought' | 'cost' | 'sold') => track('money_saved', { what });

  return (
    <FormScroll contentContainerStyle={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        {carTitle(c)}
      </AppText>
      <MoneyPanel car={c} deal={deal} />

      {looking ? (
        <>
          <SectionHead icon="calculator-outline" color={t.lane} title="How much can you pay?" style={styles.head} />
          <Card style={{ gap: space.md }}>
            <MoneyField
              key="resale"
              label="I can sell it for"
              value={c.targetPrice}
              onSave={(targetPrice) => save({ targetPrice })}
              placeholder={example(region === 'us' ? 16900 : 9500, region)}
            />
            <MoneyField
              key="goal"
              label="The profit I want"
              value={c.goalProfit}
              onSave={(goalProfit) => save({ goalProfit })}
              placeholder={example(1000, region)}
            />
          </Card>
        </>
      ) : (
        <>
          <SectionHead icon="key-outline" color={t.lane} title="Bought" style={styles.head} />
          <Card style={{ gap: space.md }}>
            <MoneyField key="paid" label="I paid" value={c.paidPrice} onSave={(paidPrice) => save({ paidPrice })} />
            <DayField label="Bought on" value={c.paidOn} onChange={(paidOn) => save({ paidOn })} />
          </Card>
        </>
      )}

      <SectionHead
        icon="receipt-outline"
        color={t.lane}
        title={looking ? 'What you’d spend on it' : 'Spent on it'}
        sub={costs.length > 1 ? tr('{total} in all', { total: money(deal.costs, region) }) : undefined}
        style={styles.head}
      />
      <CostsCard
        costs={costs}
        onAdd={(x) => {
          add.mutate(x);
          saved('cost');
        }}
        onRemove={(x) => remove.mutate(x)}
      />

      {looking ? (
        form === 'buy' ? (
          <DealForm
            priceLabel="I paid"
            dayLabel="Bought on"
            action="Save"
            start={c.askingPrice}
            onCancel={() => setForm(null)}
            onSave={(paidPrice, paidOn) => {
              save({ paidPrice, paidOn, status: 'bought' });
              saved('bought');
              setForm(null);
            }}
          />
        ) : (
          <Button label="I bought it" icon="key-outline" onPress={() => setForm('buy')} />
        )
      ) : (
        <>
          <SectionHead icon="pricetag-outline" color={t.lane} title="Selling" style={styles.head} />
          {deal.stage === 'sold' ? (
            <Card style={{ gap: space.md }}>
              <MoneyField key="sold" label="Sold for" value={c.soldPrice} onSave={(soldPrice) => save({ soldPrice })} />
              <DayField label="Sold on" value={c.soldOn} onChange={(soldOn) => save({ soldOn })} />
              <Button
                label="Not sold after all"
                kind="ghost"
                icon="arrow-undo-outline"
                onPress={() =>
                  showAlert('Back in stock?', 'The sale price and day will be cleared.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Back in stock', onPress: () => save({ soldPrice: null, soldOn: null }) },
                  ])
                }
              />
            </Card>
          ) : (
            <>
              <Card>
                <MoneyField
                  key="target"
                  label="I want to sell it for"
                  value={priceWanted(c)}
                  onSave={(price) => save(c.purpose === 'sell' ? { askingPrice: price } : { targetPrice: price })}
                  placeholder={example(region === 'us' ? 16900 : 9500, region)}
                />
              </Card>
              {form === 'sell' ? (
                <DealForm
                  priceLabel="Sold for"
                  dayLabel="Sold on"
                  action="Save"
                  start={priceWanted(c)}
                  onCancel={() => setForm(null)}
                  onSave={(soldPrice, soldOn) => {
                    save({ soldPrice, soldOn });
                    saved('sold');
                    setForm(null);
                  }}
                />
              ) : (
                <Button label="I sold it" icon="checkmark-done-outline" onPress={() => setForm('sell')} />
              )}
            </>
          )}
        </>
      )}
      <AppText variant="caption" tone="muted" align="center">
        Your numbers stay on this phone.
      </AppText>
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl },
  head: { marginTop: space.md },
  cost: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: minTouch },
  remove: { minWidth: 32, minHeight: minTouch, alignItems: 'center', justifyContent: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
});
