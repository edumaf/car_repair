// Price check (CLAUDE.md §6.7): the user adds 2-6 similar listings; we fit price against mileage and show where this
// car sits. Never a price from the LLM. Links out to valuation / listing sites for the region (no scraping).
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { listingClient } from '@/core/api/clients';
import { aiIsSample } from '@/core/api/mode';
import { FIELD_FLAGS } from '@/core/data/seed';
import { priceFarBelowSimilar } from '@/core/listing/fieldFlags';

import { isMine, priceWanted } from '@/core/deal/deal';
import { currencyAffix, exampleAmount, formatNumber, money, moneyRange, type Region } from '@/core/region';
import type { PricePosition } from '@/core/types';
import { carTitle } from '@/db/carsRepository';
import { errorText, showAlert } from '@/design/alert';
import { askAi } from '@/features/ai/askAi';
import { AppText } from '@/design/components/AppText';
import { InfoLine } from '@/design/components/InfoLine';
import { FormScroll } from '@/design/components/FormScroll';
import { CarDetailsEditor } from '@/features/car/CarDetailsEditor';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { Divider } from '@/design/components/Row';
import { ErrorState, LoadingState } from '@/design/components/States';
import { Tag } from '@/design/components/Tag';
import { parseNumber, parsePrice } from '@/core/parseNumber';
import { TextField } from '@/design/components/TextField';
import { space, useTheme, type SignalColor } from '@/design/tokens';
import { usePriceCheck } from '@/hooks/usePriceCheck';
import { useRegion } from '@/hooks/useRegion';
import { plural, tr } from '@/core/i18n/i18n';
import { SectionHead } from '@/design/components/SectionHead';
import { deleteTempImages, pickScreenshots } from '@/media/photos';
import { track } from '@/analytics/analytics';

const POSITION: Record<PricePosition, { label: string; color: SignalColor; text: string }> = {
  below: {
    label: 'Below typical',
    color: 'go',
    text: 'Cheaper than similar cars. Good, but ask why: very cheap cars sometimes hide problems.',
  },
  within: { label: 'Within the typical range', color: 'brand', text: 'In line with similar cars you found.' },
  above: { label: 'Above typical', color: 'caution', text: 'More expensive than similar cars. Use it to negotiate.' },
  unknown: { label: 'Not enough data yet', color: 'slate', text: '' },
};

/** The same three positions for the user's own car. */
const POSITION_MINE_TEXT: Record<PricePosition, string> = {
  below: 'Cheaper than similar cars. You could ask for more.',
  within: 'In line with similar cars you found.',
  above: 'More expensive than similar cars. It may take longer to sell.',
  unknown: '',
};

const SITES: Record<Region, { label: string; url: string }[]> = {
  us: [
    { label: 'Kelley Blue Book valuation', url: 'https://www.kbb.com/whats-my-car-worth/' },
    { label: 'Edmunds appraisal', url: 'https://www.edmunds.com/appraisal/' },
  ],
  uk: [{ label: 'Search Auto Trader', url: 'https://www.autotrader.co.uk/' }],
  ro: [
    { label: 'Search Autovit', url: 'https://www.autovit.ro/' },
    { label: 'Search OLX', url: 'https://www.olx.ro/auto-masini-moto-ambarcatiuni/' },
  ],
  eu: [{ label: 'Search mobile.de', url: 'https://www.mobile.de/' }],
  other: [],
};

export default function PriceCheckScreen() {
  const t = useTheme();
  const region = useRegion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { car, comps, add, remove, result } = usePriceCheck(id);
  const [form, setForm] = useState({ price: '', mileage: '', year: '', note: '' });
  const [reading, setReading] = useState(false);
  const compsCount = comps.data?.length;
  const lastCount = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (compsCount === undefined) return;
    if (lastCount.current !== undefined && lastCount.current !== compsCount && compsCount > 0) {
      track('price_check_done', { comps_count: compsCount, position: result?.position ?? 'unknown' });
    }
    lastCount.current = compsCount;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compsCount]);
  const [readFrom, setReadFrom] = useState<'ai' | 'sample' | null>(null);

  // A screenshot of a similar ad → our server reads price / mileage / year → the user checks them and adds it.
  const readScreenshot = async () => {
    if (!(await askAi())) return;
    let uris: string[] = [];
    try {
      uris = await pickScreenshots(1);
      if (!uris.length) return;
      setReading(true);
      const { fields } = await listingClient.extractListing(uris);
      setForm({
        price: fields.price ? String(fields.price) : '',
        mileage: fields.mileage ? String(fields.mileage) : '',
        year: fields.year ? String(fields.year) : '',
        note: [fields.make, fields.model].filter(Boolean).join(' '),
      });
      setReadFrom(aiIsSample() ? 'sample' : 'ai');
    } catch (e) {
      showAlert('Couldn’t read the screenshot', errorText(e));
    } finally {
      deleteTempImages(uris);
      setReading(false);
    }
  };

  if (car.isPending || comps.isPending) return <LoadingState label="Loading…" />;
  if (!car.data) return <ErrorState title="Car not found" message="It may have been removed." />;
  const c = car.data;
  const unit = c.mileageUnit;
  const price = parsePrice(form.price);

  const addComp = () => {
    if (!price) return;
    add.mutate({ price, mileage: parseNumber(form.mileage), year: parseNumber(form.year), note: form.note.trim() || null });
    setForm({ price: '', mileage: '', year: '', note: '' });
    setReadFrom(null);
  };
  // Your own price against the market; a car you bought but gave no price yet still shows what they asked.
  const mine = isMine(c) && priceWanted(c) !== null;
  const farBelow =
    !isMine(c) && priceFarBelowSimilar(c.askingPrice, result) ? FIELD_FLAGS.find((f) => f.when === 'price_far_below_similar') : undefined;

  const position = result?.position ?? 'unknown';
  const pos = mine ? { ...POSITION[position], text: POSITION_MINE_TEXT[position] } : POSITION[position];

  return (
    <FormScroll contentContainerStyle={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        {carTitle(c)}
      </AppText>

      <CarDetailsEditor
        car={c}
        hint={tr(
          isMine(c) ? 'The fair range needs your price and the mileage.' : 'The fair range needs this car’s asking price and mileage.',
        )}
      />

      <SectionHead icon="speedometer-outline" color={t.lane} title="Fair price" />
      <Card>
        <Tag label={farBelow ? 'Far below typical' : pos.label} color={farBelow ? 'warn' : pos.color} />
        {result?.fairRange ? (
          <>
            <AppText variant="number">{moneyRange(result.fairRange.low, result.fairRange.high, region)}</AppText>
            <AppText variant="label" tone="muted">
              Estimated fair range at {c.mileage != null ? formatNumber(c.mileage) : ''} {unit}, from {result.compsUsed} similar listings.
            </AppText>
            {pos.text ? (
              <AppText variant="label" raw>
                {mine ? `${tr('Your price')}: ${money(priceWanted(c)!, region)}. ${tr(pos.text)}` : tr(pos.text)}
              </AppText>
            ) : null}
          </>
        ) : result?.stats ? (
          <>
            <AppText variant="label">
              Similar listings: lowest {money(result.stats.min, region)}, middle {money(result.stats.median, region)}, highest{' '}
              {money(result.stats.max, region)}.
            </AppText>
            <AppText variant="caption" tone="muted">
              {result.note === 'need_mileage'
                ? 'Add this car’s mileage for a fair range.'
                : result.note === 'too_different'
                  ? 'These listings are too different from this car, or from each other. Add some with the same engine and a similar mileage.'
                  : result.note === 'other_years'
                    ? 'These listings are all from other years. Add some from the same year or one year apart.'
                    : 'For a fair range, add at least 3 listings with mileage, from the same year or one year apart.'}
            </AppText>
          </>
        ) : (
          <AppText variant="label" tone="muted">
            Add at least 3 listings with mileage for a fair range.
          </AppText>
        )}
        {result?.leftOut.length ? (
          <AppText variant="label" tone="caution">
            {tr('Left out: {prices}. It’s far from the others: a typing mistake?', {
              prices: result.leftOut.map((x) => money(x, region)).join(', '),
            })}
          </AppText>
        ) : null}
        {farBelow ? (
          <View style={{ gap: space.xs }}>
            <Divider />
            <Tag label="Ask why it’s so cheap" color="warn" icon="alert-circle" />
            <AppText variant="label">{farBelow.explanation}</AppText>
            <AppText variant="label" tone="brand">
              {tr('Ask: {question}', { question: tr(farBelow.ask_seller) })}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" tone="muted">
          Based only on the listings you entered. Asking prices aren’t sale prices.
        </AppText>
      </Card>

      {SITES[region].length ? (
        <>
          <SectionHead
            icon="search-outline"
            color={t.lane}
            title="Find similar cars"
            sub="Same model, ±1 year. Open a site, then add 3 to 6 listings below."
          />
          <Card>
            {SITES[region].map((x, i) => (
              <View key={x.url}>
                {i > 0 ? <Divider /> : null}
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={tr(x.label)}
                  onPress={() => Linking.openURL(x.url)}
                  style={({ pressed }) => [styles.site, pressed && { opacity: 0.7 }]}>
                  <AppText variant="bodyStrong" style={{ flex: 1 }}>
                    {x.label}
                  </AppText>
                  <Ionicons name="open-outline" size={18} color={t.brand} />
                </Pressable>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionHead
        icon="list-outline"
        color={t.lane}
        title="Similar listings"
        sub={comps.data?.length ? plural(comps.data.length, '1 added', '{n} added', '{n} adăugate') : undefined}
      />
      <Card>
        {(comps.data ?? []).map((x, i) => (
          <View key={x.id} style={{ gap: space.xs }}>
            {i > 0 ? <Divider /> : null}
            <View style={styles.compRow}>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{money(x.price, region)}</AppText>
                <InfoLine
                  variant="caption"
                  tone="muted"
                  parts={[
                    x.mileage != null ? `${formatNumber(x.mileage)} ${unit}` : tr('mileage ?'),
                    x.year ? String(x.year) : null,
                    x.note,
                  ]}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Remove this listing')}
                onPress={() => remove.mutate(x.id)}
                style={styles.trash}>
                <Ionicons name="trash-outline" size={20} color={t.muted} />
              </Pressable>
            </View>
          </View>
        ))}
        {comps.data?.length ? <Divider /> : null}
        <Button label="Fill in from a screenshot" icon="images-outline" kind="ghost" loading={reading} onPress={readScreenshot} />
        {readFrom ? (
          <AppText variant="caption" tone={readFrom === 'sample' ? 'caution' : 'muted'}>
            {readFrom === 'sample'
              ? 'Sample numbers: reading screenshots needs our server, which isn’t switched on yet.'
              : 'Read by AI from your screenshot (then deleted). Check the numbers, then add the listing.'}
          </AppText>
        ) : null}
        <TextField
          label="Price"
          {...currencyAffix(region)}
          keyboardType="number-pad"
          value={form.price}
          onChangeText={(v) => setForm({ ...form, price: v })}
          placeholder={tr('e.g. {n}', { n: exampleAmount(7900, region) })}
        />
        <View style={styles.twoCols}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Mileage"
              suffix={unit}
              keyboardType="number-pad"
              value={form.mileage}
              onChangeText={(v) => setForm({ ...form, mileage: v })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField label="Year" keyboardType="number-pad" value={form.year} onChangeText={(v) => setForm({ ...form, year: v })} />
          </View>
        </View>
        <TextField
          label="Note (optional)"
          value={form.note}
          onChangeText={(v) => setForm({ ...form, note: v })}
          placeholder={tr('Where you saw it')}
        />
        <Button label="Add listing" icon="add" kind="secondary" disabled={!price} onPress={addComp} />
      </Card>
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxxl },
  compRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  twoCols: { flexDirection: 'row', gap: space.md },
  site: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 },
  trash: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
