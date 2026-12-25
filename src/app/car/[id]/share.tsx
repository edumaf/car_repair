// Share card (CLAUDE.md §13): our line-art drawing of the car's body type (never the user's photo, VIN or plate),
// the verdict, 3 facts, on the night-road look.
// Rendered at 360 pt wide and captured at 1080 px (story 1080×1920 or post 1080×1350).
import Ionicons from '@expo/vector-icons/Ionicons';
import { makeModel } from '@/core/models/carName';
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { ApiError } from '@/core/api/types';
import { getModel } from '@/core/data/knowledge';
import { CarMissing } from '@/features/car/CarMissing';
import { APP_NAME } from '@/core/appName';
import { tr } from '@/core/i18n/i18n';
import { showRepairCosts } from '@/core/region';
import { shareFacts } from '@/core/share/shareFacts';
import { assessCar } from '@/core/verdict/carVerdict';
import { bodyKind } from '@/core/vehicle/bodyKind';
import { complaintGroupLabel } from '@/core/vehicle/labels';
import { confirmedAnswers } from '@/db/answersRepository';
import { carTitle } from '@/db/carsRepository';
import { errorText, showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { CarArt } from '@/design/components/CarArt';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { LoadingState } from '@/design/components/States';
import { VerdictSignal } from '@/design/components/VerdictSignal';
import { radius, space, themes } from '@/design/tokens';
import { useInspection } from '@/hooks/useInspection';
import { usePremium } from '@/hooks/usePremium';
import { usePriceCheck } from '@/hooks/usePriceCheck';
import { useRegion } from '@/hooks/useRegion';
import { track } from '@/analytics/analytics';

const FORMATS = [
  { value: 'story', label: 'Story 9:16' },
  { value: 'post', label: 'Post 4:5' },
] as const;
const W = 360;

export default function ShareCard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const inspection = useInspection(id);
  const { comps } = usePriceCheck(id);
  const premium = usePremium();
  const region = useRegion();
  const [format, setFormat] = useState<'story' | 'post'>('story');
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();
  const t = themes.light; // the card is always light so it looks the same everywhere

  if (inspection.car.isPending || inspection.answers.isPending || comps.isPending) return <LoadingState label="Preparing…" />;
  const car = inspection.car.data;
  if (!car) return <CarMissing />;
  const answers = confirmedAnswers(inspection.answers.data ?? {});
  const { result } = assessCar(car, answers, comps.data ?? []);
  const verdict = result.verdict;
  const checked = Object.values(answers).filter((a) => a !== 'skip').length;
  const facts = shareFacts({
    recallsCount: car.report?.recalls ? car.report.recalls.length : null,
    repairEstimate: result.repairEstimate,
    showCosts: showRepairCosts(region),
    knownProblemArea: inspection.topGroups[0] ? complaintGroupLabel(inspection.topGroups[0]) : null,
    checked,
    total: inspection.entries.length,
  });
  const story = format === 'story';
  const H = story ? (W * 1920) / 1080 : (W * 1350) / 1080;
  // A small phone shows it smaller; the picture itself always has the same size.
  const scale = Math.min(1, (width - 2 * space.lg) / W);
  const title = [car.year, makeModel(car.make, car.model)].filter(Boolean).join(' ') || carTitle(car);
  const kind = bodyKind(car.body, car.modelId ? getModel(car.modelId)?.body[0] : null);

  const share = async () => {
    setBusy(true);
    try {
      const uri = await captureRef(ref, {
        format: 'png',
        quality: 1,
        width: 1080,
        height: format === 'story' ? 1920 : 1350,
        result: 'tmpfile',
      });
      if (!(await Sharing.isAvailableAsync())) throw new ApiError('not_configured', 'Sharing isn’t available on this device.');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: tr('Share your check') });
      track('share_card_shared', { verdict, format });
    } catch (e) {
      showAlert('Couldn’t share', errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <ChoiceChips choices={FORMATS} value={format} onChange={setFormat} />
      <View style={{ width: W * scale, height: H * scale }}>
        <View style={{ transform: [{ scale }], transformOrigin: [0, 0, 0] }}>
          {/* A picture of a fixed size: its texts never follow the phone's text size, or the last lines fall off it. */}
          <View
            ref={ref}
            testID="share-card"
            collapsable={false}
            style={[styles.card, !story && styles.post, { width: W, height: H, backgroundColor: t.night }]}>
            <View style={story ? styles.top : styles.topPost}>
              <View style={styles.name}>
                <AppText variant="caps" maxFontSizeMultiplier={1} style={{ color: t.lane }}>
                  Used car check
                </AppText>
                <AppText
                  variant="display"
                  maxFontSizeMultiplier={1}
                  numberOfLines={story ? 3 : 2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                  style={{ color: t.onNight }}>
                  {title}
                </AppText>
              </View>
              {story ? null : <CarArt kind={kind} width={118} color={t.onNight} />}
            </View>
            {story ? (
              <View style={styles.road}>
                <CarArt kind={kind} width={250} color={t.onNight} />
                <Lane color={t.lane} />
              </View>
            ) : (
              <Lane color={t.lane} />
            )}
            <View style={[styles.panel, !story && styles.panelPost, { backgroundColor: t.surface }]}>
              <VerdictSignal verdict={verdict} possibleScam={result.possibleScam} theme={t} fixed />
              {facts.slice(0, story ? 3 : 2).map((f) => (
                <View key={f} style={styles.fact}>
                  <Ionicons name="checkmark-circle" size={18} color={t.brand} />
                  <AppText variant="bodyStrong" maxFontSizeMultiplier={1} numberOfLines={2} style={{ color: t.ink, flex: 1 }}>
                    {f}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.footer}>
              {!premium ? (
                <AppText variant="caps" maxFontSizeMultiplier={1} style={{ color: t.onNightMuted }}>
                  Free check
                </AppText>
              ) : null}
              <AppText variant="caption" maxFontSizeMultiplier={1} style={{ color: t.onNightMuted }} align="center">
                Guided self-check, not a professional inspection.
              </AppText>
              <AppText variant="label" maxFontSizeMultiplier={1} style={{ color: t.lane }} align="center" raw>
                {APP_NAME}
              </AppText>
            </View>
          </View>
        </View>
      </View>
      <Button label="Share" icon="share-outline" loading={busy} onPress={share} />
      <AppText variant="caption" tone="muted" align="center">
        No VIN, plate, asking price or photos are on the card.
      </AppText>
    </ScrollView>
  );
}

/** The dashed line of a road. */
function Lane({ color }: { color: string }) {
  return (
    <View style={styles.lane}>
      {Array.from({ length: 7 }, (_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.lg, alignItems: 'center', paddingBottom: space.xxxl },
  card: { borderRadius: radius.lg, padding: space.xl, gap: space.lg, justifyContent: 'space-between', overflow: 'hidden' },
  post: { padding: space.lg, gap: space.md },
  top: { gap: space.xs },
  topPost: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  name: { flexShrink: 1, flexGrow: 1, gap: space.xs },
  road: { alignItems: 'center', gap: space.sm },
  lane: { flexDirection: 'row', gap: 14, alignSelf: 'center' },
  dash: { width: 22, height: 4, borderRadius: 2 },
  panel: { borderRadius: radius.md, padding: space.lg, gap: space.sm },
  panelPost: { padding: space.md, gap: space.xs },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  footer: { alignItems: 'center', gap: 2, flexShrink: 0 },
});
