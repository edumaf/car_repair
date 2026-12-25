// Check an ad on its own, before going to see the car (CLAUDE.md §6.6: "from a car or standalone"). Nothing is saved
// until the user adds the car; then the ad goes with it.
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type ScrollView } from 'react-native';

import { announce } from '@/design/announce';
import { tr } from '@/core/i18n/i18n';
import { listingFlagsForCar } from '@/core/listing/fieldFlags';
import { listingOverall } from '@/core/listing/matchListingFlags';
import { cantCheck } from '@/core/listing/onlyLink';
import { vinIn } from '@/core/vin/vin';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { FormScroll } from '@/design/components/FormScroll';
import { space } from '@/design/tokens';
import { factsOf, ListingBox, trackListing, type ListingFill, type ReadFrom } from '@/features/listing/ListingBox';
import { fillText, listingResult, ListingSigns } from '@/features/listing/ListingSigns';
import { router } from '@/navigation';
import { setFlags } from '@/state/appFlags';
import { setListingDraft } from '@/state/listingDraft';

export default function CheckAnAd() {
  const [text, setText] = useState('');
  const [readFrom, setReadFrom] = useState<ReadFrom>(null);
  const [fields, setFields] = useState<ListingFill>({});
  const [checked, setChecked] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const facts = useMemo(() => ({ ...fields, ...factsOf(text) }), [fields, text]);
  const matches = useMemo(
    () => listingFlagsForCar({ listingText: text, askingPrice: facts.askingPrice ?? null, mileage: facts.mileage ?? null }, null),
    [text, facts],
  );
  // Back here from adding a car: the ad waits on this page, not on the next car they add.
  useFocusEffect(useCallback(() => setListingDraft(null), []));

  const show = (result: boolean) => {
    setChecked(result);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const add = () => {
    setListingDraft({
      text: text.trim(),
      askingPrice: facts.askingPrice ?? null,
      mileage: facts.mileage ?? null,
      mileageUnit: facts.mileageUnit ?? null,
    });
    setFlags({ adding: 'buy' });
    const vin = vinIn(text);
    if (vin) router.push({ pathname: '/add/vin', params: { vin } });
    else router.push('/add/model');
  };

  return (
    <FormScroll ref={scroll} contentContainerStyle={styles.content}>
      <View style={{ gap: space.xs }}>
        <AppText variant="title" accessibilityRole="header">
          {checked ? 'What the ad says' : 'Before you call the seller'}
        </AppText>
        <AppText tone="muted">
          {checked
            ? 'We look at the words in the ad. Only seeing the car tells you what it’s really like.'
            : 'Scams, hidden damage, missing papers: paste the ad and see its warning signs.'}
        </AppText>
      </View>
      {checked ? (
        <>
          <Card>
            <ListingSigns
              matches={matches}
              text={text}
              note={fillText(facts) ? tr('In the ad: {facts}', { facts: fillText(facts) }) : null}
            />
          </Card>
          <Button label="Add this car" icon="add" onPress={add} />
          <AppText variant="caption" tone="muted" align="center">
            The ad goes with it, and you see the known problems of that model.
          </AppText>
          <Button label="Edit the ad’s text" kind="ghost" onPress={() => show(false)} />
          <Button
            label="Check another ad"
            kind="ghost"
            onPress={() => {
              setText('');
              setReadFrom(null);
              setFields({});
              show(false);
            }}
          />
        </>
      ) : (
        <>
          <Card>
            <ListingBox
              text={text}
              onText={setText}
              readFrom={readFrom}
              onRead={(read, from, found) => {
                setText(read);
                setReadFrom(from);
                setFields(found);
              }}>
              <Button
                label="Check the ad"
                icon="search"
                disabled={!text.trim() || !!cantCheck(text)}
                onPress={() => {
                  trackListing(listingOverall(matches), readFrom);
                  announce(listingResult(matches, text));
                  show(true);
                }}
              />
            </ListingBox>
          </Card>
          <AppText variant="caption" tone="muted" align="center">
            Pasted text is checked on your phone. Nothing is uploaded.
          </AppText>
        </>
      )}
    </FormScroll>
  );
}

const styles = StyleSheet.create({ content: { padding: space.lg, gap: space.md, paddingBottom: space.xxxl } });
