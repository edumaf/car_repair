import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { listingClient } from '@/core/api/clients';
import { aiIsSample } from '@/core/api/mode';
import { tr } from '@/core/i18n/i18n';

import { errorText, showAlert } from '@/design/alert';
import { askAi } from '@/features/ai/askAi';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { CarArt } from '@/design/components/CarArt';
import { Card } from '@/design/components/Card';
import { NightPanel } from '@/design/components/NightPanel';
import { Divider, Row } from '@/design/components/Row';
import { Screen } from '@/design/components/Screen';
import { radius, space, useTheme } from '@/design/tokens';
import { PhotoPermissionError, captureTempPhoto, deleteTempImages, type PhotoSource } from '@/media/photos';
import { SideSwitch } from '@/features/garage/SideSwitch';
import { openLookUp } from '@/features/model/openLookUp';
import { useFlags } from '@/hooks/useFlags';
import { router } from '@/navigation';
import { setFlags } from '@/state/appFlags';
import { setListingDraft } from '@/state/listingDraft';

/** Where the VIN is: a car outline with the two usual spots marked in road-paint yellow. */
function VinSpots() {
  const t = useTheme();
  return (
    <View style={styles.spots} accessible={false} importantForAccessibility="no-hide-descendants">
      <CarArt kind="sedan" width={180} color={t.onNight} />
      {/* Windshield (driver side) and door jamb (B-pillar), in drawing coordinates scaled from 240×100. */}
      <View style={[styles.spot, { left: (172 / 240) * 180 - 7, top: (44 / 100) * 75 - 7, borderColor: t.lane }]} />
      <View style={[styles.spot, { left: (128 / 240) * 180 - 7, top: (64 / 100) * 75 - 7, borderColor: t.lane }]} />
    </View>
  );
}

// Add a car (CLAUDE.md §6.2).
export default function CheckScreen() {
  const t = useTheme();
  const { adding } = useFlags();
  const selling = adding === 'sell';
  const [reading, setReading] = useState(false);

  // An ad on its way into a car stays with that car only.
  useFocusEffect(useCallback(() => setListingDraft(null), []));

  // VIN photo → our server reads the 17 characters (free, daily cap) → the user checks them on the VIN screen.
  const readVinPhoto = async (source: PhotoSource) => {
    let uri: string | null = null;
    try {
      uri = await captureTempPhoto(source);
      if (!uri) return;
      setReading(true);
      const { vin } = await listingClient.readVin(uri);
      if (vin) router.push({ pathname: '/add/vin', params: { vin, from: aiIsSample() ? 'sample' : 'photo' } });
      else showAlert('Couldn’t read the VIN', 'Try again a bit closer, without glare, or type it.');
    } catch (e) {
      if (e instanceof PhotoPermissionError)
        showAlert('Permission needed', tr('{message} Turn it on in the iPhone Settings app.', { message: tr(e.message) }));
      else showAlert('Couldn’t read the VIN', errorText(e));
    } finally {
      if (uri) deleteTempImages([uri]);
      setReading(false);
    }
  };
  const askSource = async () => {
    if (!(await askAi())) return;
    // The browser preview has no camera and no multi-button alerts: go straight to the photo library there.
    if (Platform.OS === 'web') return void readVinPhoto('library');
    showAlert('Photo of the VIN', 'Door-jamb sticker or the plate at the base of the windshield.', [
      { text: 'Take a photo', onPress: () => readVinPhoto('camera') },
      { text: 'Choose from photos', onPress: () => readVinPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };
  return (
    <Screen>
      {/* Whose car is it? It decides whether the app talks to a buyer or to the owner. */}
      <SideSwitch side={adding} onChange={(x) => setFlags({ adding: x })} />
      <NightPanel style={styles.hero}>
        <AppText variant="hero" tone="onNight" accessibilityRole="header">
          {selling ? 'Add your car' : 'Start with the VIN'}
        </AppText>
        <AppText tone="onNightMuted">
          {selling
            ? 'With its VIN: the 17-character code on the windshield, the driver’s door frame or your papers.'
            : 'The 17-character code on the windshield or the driver’s door frame.'}
        </AppText>
        <VinSpots />
        <Button label="Scan the VIN barcode" kind="road" icon="barcode-outline" onPress={() => router.push('/add/scan')} />
        {/* The other two ways to enter the same VIN, side by side under the main one. */}
        <View style={[styles.typeRow, { borderColor: t.nightRaised }]}>
          <View style={styles.half}>
            <Button label="Type it" kind="roadGhost" compact icon="keypad-outline" onPress={() => router.push('/add/vin')} />
          </View>
          <View style={[styles.split, { backgroundColor: t.nightRaised }]} />
          <View style={styles.half}>
            {reading ? (
              <ActivityIndicator color={t.lane} style={styles.reading} accessibilityLabel={tr('Reading the VIN…')} />
            ) : (
              <Button label="Take a photo" kind="roadGhost" compact icon="camera-outline" onPress={askSource} />
            )}
          </View>
        </View>
      </NightPanel>

      <AppText variant="heading" accessibilityRole="header">
        No VIN yet?
      </AppText>
      <Card>
        <Row
          icon="list-outline"
          title="Pick make and model"
          subtitle="Works for cars from any country"
          onPress={() => router.push('/add/model')}
        />
        <Divider />
        <Row
          icon="search-outline"
          title="US car not in our list?"
          subtitle="Every US model in NHTSA’s list"
          onPress={() => router.push('/add/ymm')}
        />
      </Card>
      <AppText variant="heading" accessibilityRole="header">
        Just looking?
      </AppText>
      <Card>
        {selling ? null : (
          <>
            <Row
              icon="newspaper-outline"
              title="Check an ad"
              subtitle="Paste its text and see the warning signs"
              onPress={() => router.push('/listing')}
            />
            <Divider />
          </>
        )}
        <Row icon="book-outline" title="Look up a model" subtitle="Known problems and recalls, without adding a car" onPress={openLookUp} />
      </Card>
      <AppText variant="caption" tone="muted">
        Recall, complaint and rating data: U.S. National Highway Traffic Safety Administration (NHTSA). Not affiliated with NHTSA or any
        manufacturer.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space.md },
  spots: { alignSelf: 'center', width: 180, height: 75, marginVertical: space.sm },
  spot: { position: 'absolute', width: 14, height: 14, borderRadius: radius.pill, borderWidth: 3 },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    marginHorizontal: -space.xl,
    marginBottom: -space.md,
    paddingHorizontal: space.xs,
  },
  half: { flex: 1 },
  split: { width: 1, alignSelf: 'stretch', marginVertical: space.md },
  reading: { minHeight: 52 },
});
