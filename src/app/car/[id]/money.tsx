// The money in a car (owner, 2026-12-22), for people who buy and sell: the most to pay before buying, what was paid
// and spent, the price wanted, and the profit once it's sold. Only the user's own numbers; they never leave the phone.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, type ScrollView, StyleSheet, View } from 'react-native';

import { track } from '@/analytics/analytics';
import { COST_KIND_LABEL, COST_KINDS, costKindOf, dealOf, priceWanted, type Cost, type CostKind } from '@/core/deal/deal';
import { tr } from '@/core/i18n/i18n';
import { parseNumber } from '@/core/parseNumber';
import { currencyAffix, exampleAmount, money, type Region } from '@/core/region';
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
import { DealForm } from '@/features/deal/DealForm';
import { MoneyField } from '@/features/deal/MoneyField';
import { MoneyPanel } from '@/features/deal/MoneyPanel';
import { useCar, useUpdateCar } from '@/hooks/useCars';
import { useCosts } from '@/hooks/useCosts';
import { useRegion } from '@/hooks/useRegion';

const example = (n: number, region: Region) => tr('e.g. {n}', { n: exampleAmount(n, region) });

function CostsCard({ costs, onAdd, onRemove }: { costs: Cost[]; onAdd: (c: Omit<Cost, 'id'>) => void; onRemove: (id: string) => void }) {
  const t = useTheme();
  const region = useRegion();
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<CostKind | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const value = parseNumber(amount);
  // Not picked by hand: "ITP" in the note is papers, "brake pads" parts.
  const kind = picked ?? costKindOf(note) ?? 'repair';
  const close = () => {
    setAdding(false);
    setPicked(null);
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
            onChange={setPicked}
          />
          <TextField
            label="Amount"
            {...currencyAffix(region)}
            keyboardType="decimal-pad"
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

export default function MoneyScreen() {
  const t = useTheme();
  const region = useRegion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const car = useCar(id);
  const update = useUpdateCar(id);
  const { isPending, costs, add, remove } = useCosts(id);
  const [form, setForm] = useState<'buy' | 'sell' | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  if (car.isPending || isPending) return <LoadingState label="Loading…" />;
  if (!car.data) return <ErrorState title="Car not found" message="It may have been removed." />;
  const c = car.data;
  const deal = dealOf(c, costs);
  const looking = deal.stage === 'looking' || deal.stage === 'passed';
  const save = (patch: CarPatch) => update.mutate(patch);
  /** The form is at the bottom; what it changed is the number at the top. */
  const done = () => {
    setForm(null);
    scroll.current?.scrollTo({ y: 0, animated: true });
  };
  // What is entered, never how much (CLAUDE.md §14: no prices in analytics).
  const saved = (what: 'bought' | 'cost' | 'sold') => track('money_saved', { what });

  return (
    <FormScroll ref={scroll} contentContainerStyle={styles.content}>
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
            <DayField label="Bought on" value={c.paidOn} max={c.soldOn} onChange={(paidOn) => save({ paidOn })} />
            {deal.stage === 'stock' && c.purpose === 'buy' ? (
              <Button
                label="Not bought after all"
                kind="ghost"
                icon="arrow-undo-outline"
                onPress={() =>
                  showAlert('Not bought after all?', 'The price you paid and the day will be cleared.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Not bought', onPress: () => save({ status: 'considering', paidPrice: null, paidOn: null }) },
                  ])
                }
              />
            ) : null}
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
            kind="buy"
            start={c.askingPrice}
            scroller={scroll}
            onCancel={() => setForm(null)}
            onSave={(paidPrice, paidOn) => {
              save({ paidPrice, paidOn, status: 'bought' });
              saved('bought');
              done();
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
              <DayField label="Sold on" value={c.soldOn} min={c.paidOn} onChange={(soldOn) => save({ soldOn })} />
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
                  kind="sell"
                  start={priceWanted(c)}
                  notBefore={c.paidOn}
                  scroller={scroll}
                  onCancel={() => setForm(null)}
                  onSave={(soldPrice, soldOn) => {
                    save({ soldPrice, soldOn });
                    saved('sold');
                    done();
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
