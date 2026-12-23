// Share card (CLAUDE.md §13): our line-art drawing of the car's body type (never the user's photo, VIN or plate),
// the verdict, 3 facts, on the night-road look.
// Rendered at 360 pt wide and captured at 1080 px (story 1080×1920 or post 1080×1350).
import Ionicons from '@expo/vector-icons/Ionicons';
import { makeModel } from '@/core/models/carName';
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { ApiError } from '@/core/api/types';
import { getModel } from '@/core/data/knowledge';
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
import { ErrorState, LoadingState } from '@/design/components/States';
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
  const t = themes.light; // the card is always light so it looks the same everywhere

  if (inspection.car.isPending || inspection.answers.isPending || comps.isPending) return <LoadingState label="Preparing…" />;
  const car = inspection.car.data;
  if (!car) return <ErrorState title="Car not found" message="It may have been removed." />;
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
  const H = format === 'story' ? (W * 1920) / 1080 : (W * 1350) / 1080;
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
      <View ref={ref} collapsable={false} style={[styles.card, { width: W, height: H, backgroundColor: t.night }]}>
        <View style={styles.top}>
          <AppText variant="caps" style={{ color: t.lane }}>
            Used car check
          </AppText>
          <AppText variant="display" style={{ color: t.onNight }}>
            {title}
          </AppText>
        </View>
        <View style={styles.road}>
          <CarArt kind={kind} width={format === 'story' ? 250 : 200} color={t.onNight} />
          <View style={styles.lane}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={[styles.dash, { backgroundColor: t.lane }]} />
            ))}
          </View>
        </View>
        <View style={[styles.panel, { backgroundColor: t.surface }]}>
          <VerdictSignal verdict={verdict} possibleScam={result.possibleScam} theme={t} />
          {facts.map((f) => (
            <View key={f} style={styles.fact}>
              <Ionicons name="checkmark-circle" size={18} color={t.brand} />
              <AppText variant="bodyStrong" style={{ color: t.ink, flex: 1 }}>
                {f}
              </AppText>
            </View>
          ))}
        </View>
        <View style={styles.footer}>
          {!premium ? (
            <AppText variant="caps" style={{ color: t.onNightMuted }}>
              Free check
            </AppText>
          ) : null}
          <AppText variant="caption" style={{ color: t.onNightMuted }} align="center">
            Guided self-check, not a professional inspection.
          </AppText>
          <AppText variant="label" style={{ color: t.lane }} align="center">
            Used Car Check
          </AppText>
        </View>
      </View>
      <Button label="Share" icon="share-outline" loading={busy} onPress={share} />
      <AppText variant="caption" tone="muted" align="center">
        No VIN, plate, price or photos are on the card.
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.lg, alignItems: 'center', paddingBottom: space.xxxl },
  card: { borderRadius: radius.lg, padding: space.xl, gap: space.lg, justifyContent: 'space-between', overflow: 'hidden' },
  top: { gap: space.xs },
  road: { alignItems: 'center', gap: space.sm },
  lane: { flexDirection: 'row', gap: 14 },
  dash: { width: 22, height: 4, borderRadius: 2 },
  panel: { borderRadius: radius.md, padding: space.lg, gap: space.sm },
  fact: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  footer: { alignItems: 'center', gap: 2 },
});
