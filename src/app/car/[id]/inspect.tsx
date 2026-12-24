// Guided inspection (CLAUDE.md §6.4): one checklist item at a time, section chips with progress, answers, notes,
// photos and AI photo suggestions the user confirms or dismisses. Saves continuously; works offline except AI checks.
// `mode=quick`: only the 10 checks of the quick check, without the sections (core/checklist/quickCheck).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type ListViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { problemsAbout } from '@/core/checklist/problemsAbout';
import { progress, type ChecklistEntry } from '@/core/checklist/buildChecklist';
import { getChecklistItem } from '@/core/data/seed';
import { LIGHT_LABEL, mapDashboardLights } from '@/core/photoCheck/dashboard';
import { INFO_FINDINGS, checkOfFinding, findingLabel } from '@/core/photoCheck/findings';
import type { Answer, PhotoCheckType } from '@/core/types';
import { normalizeVin, sameVin } from '@/core/vin/vin';
import { confirmedAnswers, countPhotoChecks, type AnswerRecord, type PhotoCheckRecord } from '@/db/answersRepository';
import { getDb } from '@/db/db';
import { announce } from '@/design/announce';
import { AnswerBar } from '@/design/components/AnswerBar';
import type { CarRecord } from '@/db/carsRepository';
import { errorText } from '@/design/alert';
import { askAi } from '@/features/ai/askAi';
import { useFlags } from '@/hooks/useFlags';
import { AppText } from '@/design/components/AppText';
import { SECTION_ZONE, WalkaroundMap } from '@/design/components/WalkaroundMap';
import { Button } from '@/design/components/Button';
import { MiniSignal } from '@/design/components/MiniSignal';
import { PhotoFindingChip } from '@/design/components/PhotoFindingChip';
import { LoadingState } from '@/design/components/States';
import { SEVERITY_LABEL, SeverityTag, Tag } from '@/design/components/Tag';
import { hairline, minTouch, radius, space, useTheme } from '@/design/tokens';
import { type } from '@/design/typography';
import { ApiError } from '@/core/api/types';
import { canRunPhotoCheck } from '@/core/limits';
import { useInspection } from '@/hooks/useInspection';
import { useKeyboardShown } from '@/hooks/useKeyboardShown';
import { useOnBackground } from '@/hooks/useOnBackground';
import { AllChecksSheet } from '@/features/inspection/AllChecksSheet';
import { PhotoViewer } from '@/features/inspection/PhotoViewer';
import { useUpdateCar } from '@/hooks/useCars';
import { usePremium } from '@/hooks/usePremium';
import { tellPhotoFailed } from '@/media/photoErrors';
import { capturePhoto, photoFileUri, type PhotoSource } from '@/media/photos';
import { plural, tr } from '@/core/i18n/i18n';
import { formatNumber } from '@/core/region';
import { centerOffset } from '@/core/ui/centerOffset';
import { isMine } from '@/core/deal/deal';
import { gaugeSegments } from '@/core/report/lamps';
import { CarMissing } from '@/features/car/CarMissing';
import { router } from '@/navigation';

type Inspection = ReturnType<typeof useInspection>;

function SectionChips({
  inspection,
  answers,
  currentSection,
  onJump,
}: {
  inspection: Inspection;
  answers: Record<string, Answer>;
  currentSection: string;
  onJump: (sectionId: string) => void;
}) {
  const t = useTheme();
  // The strip scrolls by itself so the current section's chip is always in view (owner, phone test 2026-11-25:
  // in "Test drive" the lit chip was off screen). Layouts are measured as the chips render.
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const chipBoxes = useRef(new Map<string, { x: number; width: number }>());
  const size = useRef({ viewport: 0, content: 0 });
  const showChip = (sectionId: string, animated: boolean) => {
    // Needs the chip, the strip and its content measured; whichever arrives last does the scroll.
    const box = chipBoxes.current.get(sectionId);
    if (box && size.current.viewport && size.current.content) {
      strip.current?.scrollTo({ x: centerOffset(box, size.current.viewport, size.current.content), animated });
    }
  };
  useEffect(() => {
    showChip(currentSection, true);
  }, [currentSection]);
  return (
    <ScrollView
      ref={strip}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      onLayout={(e) => {
        size.current.viewport = e.nativeEvent.layout.width;
        showChip(currentSection, false);
      }}
      onContentSizeChange={(w) => {
        size.current.content = w;
        showChip(currentSection, false);
      }}>
      {inspection.sections.map((s) => {
        const p = progress(s.entries, answers);
        const on = s.section.id === currentSection;
        const done = p.touched === p.total;
        return (
          <Pressable
            key={s.section.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={tr('{section}, {done} of {total} done', { section: tr(s.section.title), done: p.touched, total: p.total })}
            onPress={() => onJump(s.section.id)}
            onLayout={(e) => {
              chipBoxes.current.set(s.section.id, { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width });
              if (on) showChip(s.section.id, false); // opening the inspection in a later section
            }}
            style={[styles.chip, { backgroundColor: on ? t.ink : t.surface, borderColor: on ? t.ink : t.border }]}>
            {done ? <Ionicons name="checkmark-circle" size={14} color={on ? t.bg : t.go} /> : null}
            <AppText variant="label" style={{ color: on ? t.bg : t.ink }}>
              {s.section.title}
            </AppText>
            <AppText variant="caption" style={{ color: on ? t.bg : t.muted, fontVariant: ['tabular-nums'] }}>
              {p.touched}/{p.total}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const CONFIDENCE_LABEL = {
  high: 'The AI is quite sure.',
  medium: 'The AI is fairly sure.',
  low: 'The AI isn’t sure: look closely.',
} as const;

const GAUGE = 18;

/** Overall progress, and the way into the "All checks" list (tap it). In the quick check: into the full one. */
function OverallBar({
  checked,
  total,
  quickOf,
  onOpenList,
}: {
  checked: number;
  total: number;
  /** Quick check: how many checks the full one has. */
  quickOf?: number;
  onOpenList: () => void;
}) {
  const t = useTheme();
  const segments = quickOf ? total : GAUGE;
  return (
    <View style={styles.overall}>
      {/* The same fuel-gauge segments as the car report and the garage. */}
      <View style={styles.segments}>
        {Array.from({ length: segments }, (_, i) => (
          <View key={i} style={[styles.segment, { backgroundColor: i < gaugeSegments(checked, total, segments) ? t.brand : t.sunken }]} />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          quickOf
            ? tr('Switch to the full check, {n} checks', { n: quickOf })
            : tr('All checks, {checked} of {total} checked', { checked, total })
        }
        onPress={onOpenList}
        hitSlop={6}
        style={({ pressed }) => [styles.allBtn, { borderColor: t.border, backgroundColor: t.surface }, pressed && { opacity: 0.6 }]}>
        <Ionicons name={quickOf ? 'clipboard-outline' : 'list'} size={18} color={t.brand} />
        <AppText variant="label" tone="brand">
          {quickOf ? 'Full check' : 'All checks'}
        </AppText>
        <AppText variant="caption" tone="muted" raw style={{ fontVariant: ['tabular-nums'] }}>
          {quickOf ?? `${checked}/${total}`}
        </AppText>
      </Pressable>
    </View>
  );
}

function PhotoResults({
  checks,
  inspection,
  applicable,
  car,
}: {
  checks: PhotoCheckRecord[];
  inspection: Inspection;
  applicable: Set<string>;
  car: CarRecord;
}) {
  const t = useTheme();
  const update = useUpdateCar(car.id);
  const carVin = car.vin;
  return (
    <>
      {checks.map((pc) => {
        const r = pc.result;
        const lights = mapDashboardLights(r.lights, applicable);
        const trx = r.transcriptions ?? {};
        const readVin = trx.vin_text ? normalizeVin(trx.vin_text) : null;
        const vinFits = !!readVin && !!carVin && sameVin(readVin, carVin);
        // The sample answer always reads the same VIN: a red "doesn't match" about it would only scare.
        const compareVin = !!carVin && !pc.sample;
        const odometer = trx.odometer_value ?? null;
        const odometerUnit = trx.odometer_unit ?? car.mileageUnit;
        return (
          <View key={pc.id} style={styles.results}>
            {pc.sample ? <Tag label="Sample AI result" color="slate" icon="flask-outline" /> : null}
            {!r.quality.ok ? (
              <AppText variant="label" tone="caution">
                Photo unclear. {r.quality.retake_tip ?? 'Try again with more light, closer.'}
              </AppText>
            ) : null}
            {r.findings
              .filter((f) => !INFO_FINDINGS.has(f.code))
              .map((f) => (
                <PhotoFindingChip
                  key={f.code}
                  title={findingLabel(f.code)}
                  detail={`${tr(f.description)} ${tr(CONFIDENCE_LABEL[f.confidence])}`}
                  decision={pc.decisions[f.code]}
                  onConfirm={() =>
                    inspection.decide.mutate({
                      photoCheckId: pc.id,
                      key: f.code,
                      decision: 'confirmed',
                      targetItemId: checkOfFinding(f.code, pc.itemId),
                    })
                  }
                  onDismiss={() =>
                    inspection.decide.mutate({
                      photoCheckId: pc.id,
                      key: f.code,
                      decision: 'dismissed',
                      targetItemId: checkOfFinding(f.code, pc.itemId),
                    })
                  }
                />
              ))}
            {lights.stopDriving ? (
              <AppText variant="bodyStrong" tone="stop">
                {isMine(car)
                  ? 'A red warning light is on. Stop driving and have a mechanic look at it.'
                  : 'A red warning light is on. Stop driving, and don’t buy without a mechanic’s check.'}
              </AppText>
            ) : null}
            {lights.suggestions.map((s) => (
              <PhotoFindingChip
                key={`${s.light}-${s.itemId}`}
                title={tr('{light} light is on', { light: tr(LIGHT_LABEL[s.light]) })}
                detail={tr('Confirm adds this to the problems: {problem}.', {
                  problem: tr(getChecklistItem(s.itemId)?.problem ?? s.itemId),
                })}
                decision={pc.decisions[`light:${s.light}:${s.itemId}`]}
                onConfirm={() =>
                  inspection.decide.mutate({
                    photoCheckId: pc.id,
                    key: `light:${s.light}:${s.itemId}`,
                    decision: 'confirmed',
                    targetItemId: s.itemId,
                  })
                }
                onDismiss={() =>
                  inspection.decide.mutate({
                    photoCheckId: pc.id,
                    key: `light:${s.light}:${s.itemId}`,
                    decision: 'dismissed',
                    targetItemId: s.itemId,
                  })
                }
              />
            ))}
            {lights.recheck.length ? (
              <AppText variant="label" tone="muted">
                {tr('Light on: {lights}. This can be normal right after starting. Look again after 10 seconds.', {
                  lights: lights.recheck.map((l) => tr(LIGHT_LABEL[l])).join(', '),
                })}
              </AppText>
            ) : null}
            {odometer != null ? (
              <AppText variant="label">
                AI read the odometer: {formatNumber(odometer)} {odometerUnit}
              </AppText>
            ) : null}
            {odometer != null && !pc.sample && (car.mileage !== odometer || car.mileageUnit !== odometerUnit) ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => update.mutate({ mileage: odometer, mileageUnit: odometerUnit })}
                style={styles.addNote}>
                <Ionicons name="speedometer-outline" size={18} color={t.brand} />
                <AppText variant="label" tone="brand">
                  Save as this car’s mileage
                </AppText>
              </Pressable>
            ) : null}
            {trx.dot_code ? <AppText variant="label">AI read the tire date code: {trx.dot_code}</AppText> : null}
            {readVin ? (
              <AppText variant="label" tone={compareVin && !vinFits ? 'stop' : 'ink'}>
                AI read the VIN: {readVin}
                {compareVin ? (vinFits ? ' (matches)' : tr('. It doesn’t match {vin}. Check it yourself.', { vin: carVin })) : ''}
              </AppText>
            ) : null}
            {trx.title_brand_words?.length ? (
              <AppText variant="bodyStrong" tone="stop">
                Title words spotted: {trx.title_brand_words.join(', ')}
              </AppText>
            ) : null}
            {r.findings.length === 0 && r.lights.length === 0 && r.quality.ok && !readVin && trx.odometer_value == null ? (
              <AppText variant="label" tone="muted">
                AI didn’t spot anything in this photo. That doesn’t mean there’s nothing there: check it yourself too.
              </AppText>
            ) : null}
          </View>
        );
      })}
    </>
  );
}

function ItemCard({
  entry,
  record,
  checks,
  inspection,
  sectionTitle,
  position,
}: {
  entry: ChecklistEntry;
  record: AnswerRecord | undefined;
  checks: PhotoCheckRecord[];
  inspection: Inspection;
  sectionTitle: string;
  position: string;
}) {
  const t = useTheme();
  const { item } = entry;
  const [noteOpen, setNoteOpen] = useState(!!record?.note);
  const [noteText, setNoteText] = useState(record?.note ?? '');
  // Save the note when leaving the item too: tapping Next/Back with the keyboard still open doesn't always blur
  // the field first, and the card is replaced right away.
  const unsavedNote = useRef<string | null>(null);
  const saveNote = inspection.note.mutate;
  useEffect(
    () => () => {
      if (unsavedNote.current !== null) saveNote({ itemId: item.id, text: unsavedNote.current });
    },
    [item.id, saveNote],
  );
  useOnBackground(() => {
    if (unsavedNote.current !== null) saveNote({ itemId: item.id, text: unsavedNote.current });
    unsavedNote.current = null;
  });
  const busy = inspection.photo.isPending && inspection.photo.variables?.itemId === item.id;
  const failed = inspection.photo.isError && inspection.photo.variables?.itemId === item.id ? inspection.photo.variables : null;
  const [viewing, setViewing] = useState<string | null>(null);
  const premium = usePremium();
  const applicable = useMemo(() => new Set(inspection.entries.map((e) => e.item.id)), [inspection.entries]);
  // (The parent keys this card by item id, so note state starts fresh for every item.)

  const outOfChecks = (e: unknown) => e instanceof ApiError && e.code === 'quota_exceeded';
  const toPaywall = () => router.push({ pathname: '/paywall', params: { placement: 'photo_limit' } });
  const runPhoto = (uri: string, photoType: PhotoCheckType | null) =>
    // The server is the source of truth for free checks once the backend is live.
    inspection.photo.mutate({ itemId: item.id, uri, photoType }, { onError: (e) => outOfChecks(e) && toPaywall() });

  // What happens to the photo, said aloud for VoiceOver: the results appear far from the button that was tapped.
  const photoState = busy && inspection.photo.variables?.photoType ? 'Checking the photo…' : failed ? 'The AI check failed.' : null;
  useEffect(() => announce(photoState), [photoState]);
  const spoken = useRef(checks.length);
  useEffect(() => {
    const last = checks.at(-1);
    if (last && checks.length > spoken.current) {
      const found = last.result.findings.filter((f) => !INFO_FINDINGS.has(f.code)).map((f) => tr(findingLabel(f.code)));
      announce(
        !last.result.quality.ok
          ? 'Photo unclear.'
          : found.length || last.result.lights.length
            ? tr('AI noticed: {what}. Confirm or dismiss it.', {
                what: [...found, ...last.result.lights.map((l) => tr(LIGHT_LABEL[l]))].join(', '),
              })
            : 'AI didn’t spot anything in this photo.',
      );
    }
    spoken.current = checks.length;
  }, [checks]);

  // Said no to sending pictures to the AI: photos are only kept with the check.
  const { aiAllowed } = useFlags();
  const aiCheck = aiAllowed === false ? null : item.photo_check;
  const photoUris = record?.photoUris ?? [];
  // Taken without signal, over the free limit, or the app closed in between: the AI never saw it, and that must not look
  // the same as "nothing found".
  const unchecked = aiCheck
    ? photoUris.filter((u) => !checks.some((c) => c.photoUri === u) && !(busy && inspection.photo.variables?.uri === u))
    : [];

  /** Free: 10 AI photo checks a month; the photo is always saved. (The server has its own count, and the last word.) */
  const mayCheck = async () => {
    const now = new Date();
    const month = (add: number) => new Date(now.getFullYear(), now.getMonth() + add, 1).getTime();
    return canRunPhotoCheck(premium, premium ? 0 : await countPhotoChecks(getDb(), month(0), month(1)));
  };

  const checkSaved = async () => {
    try {
      if (!(await askAi())) return;
      for (const uri of unchecked) {
        if (!(await mayCheck())) return toPaywall();
        await inspection.photo.mutateAsync({ itemId: item.id, uri, photoType: aiCheck, alreadySaved: true });
      }
    } catch (e) {
      if (outOfChecks(e)) toPaywall(); // anything else is said under the photos
    }
  };

  const addPhoto = async (source: PhotoSource) => {
    try {
      const photoCheck = aiCheck && (await askAi()) ? aiCheck : null;
      const uri = await capturePhoto(source, item.id);
      if (!uri) return;
      const allowAi = await mayCheck();
      runPhoto(uri, allowAi ? photoCheck : null);
      if (photoCheck && !allowAi) toPaywall();
    } catch (e) {
      tellPhotoFailed(e, 'Couldn’t add the photo');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          {/* The section is already lit in the chip strip above: only the position here. */}
          <View
            style={styles.tags}
            accessible
            accessibilityLabel={`${tr(sectionTitle)}, ${position}, ${tr(SEVERITY_LABEL[item.severity])}`}>
            <SeverityTag severity={item.severity} />
            <AppText variant="caption" tone="muted">
              {position}
            </AppText>
          </View>
          <AppText variant="title" accessibilityRole="header">
            {item.title}
          </AppText>
        </View>
        <WalkaroundMap zone={SECTION_ZONE[item.section]} />
      </View>
      {entry.knownProblemArea ? <Tag label="Known problem area for this model" color="brand" icon="flag" /> : null}

      <AppText variant="overline" tone="muted">
        How to check
      </AppText>
      {item.how_to_check.map((step, i) => (
        <View key={i} style={styles.step}>
          <AppText variant="bodyStrong" tone="brand" style={styles.stepNum}>
            {i + 1}
          </AppText>
          <AppText style={{ flex: 1 }}>{step}</AppText>
        </View>
      ))}

      <AppText variant="overline" tone="muted">
        Bad signs
      </AppText>
      {item.bad_signs.map((b, i) => (
        <View key={i} style={styles.step}>
          <Ionicons name="alert-circle-outline" size={18} color={t.warn} style={{ marginTop: 2 }} />
          <AppText style={{ flex: 1 }}>{b}</AppText>
        </View>
      ))}

      {(() => {
        const notes = problemsAbout(item, inspection.modelProblems).slice(0, 2);
        return notes.length ? (
          <View style={[styles.modelNotes, { backgroundColor: t.tint.brand }]}>
            <AppText variant="overline" tone="brand">
              Known problems of this model
            </AppText>
            {notes.map((p) => (
              <View key={p.id} style={{ gap: 2 }}>
                <AppText variant="bodyStrong">{p.title}</AppText>
                {p.what_to_check.slice(0, 2).map((c, i) => (
                  <AppText key={i} variant="label">
                    → {c}
                  </AppText>
                ))}
              </View>
            ))}
          </View>
        ) : null;
      })()}

      {item.section === 'test_drive' ? (
        <AppText variant="label" tone="muted">
          {inspection.car.data && isMine(inspection.car.data)
            ? 'Only drive where it’s safe and legal. If a red warning light comes on, stop and have a mechanic look at it.'
            : 'Only drive where it’s safe and legal, with the seller’s OK. If a red warning light comes on, stop and don’t buy without a mechanic’s check.'}
        </AppText>
      ) : null}

      <View style={styles.photoRow}>
        {photoUris.map((uri) => (
          <Pressable
            key={uri}
            accessibilityRole="imagebutton"
            accessibilityLabel={tr('Open the photo')}
            onPress={() => setViewing(uri)}
            style={({ pressed }) => pressed && { opacity: 0.7 }}>
            <Image source={{ uri: photoFileUri(uri) }} style={[styles.thumb, { borderColor: t.border }]} contentFit="cover" />
          </Pressable>
        ))}
        {busy ? (
          <View style={[styles.thumb, styles.thumbBusy, { borderColor: t.border, backgroundColor: t.sunken }]}>
            <ActivityIndicator color={t.brand} />
          </View>
        ) : null}
      </View>
      <PhotoViewer
        uri={viewing && photoFileUri(viewing)}
        onClose={() => setViewing(null)}
        onRemove={() => {
          if (viewing) inspection.removePhoto.mutate({ itemId: item.id, uri: viewing });
          setViewing(null);
        }}
      />
      <View style={styles.photoButtons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr(aiCheck ? 'Take photo · AI check' : 'Take photo')}
          onPress={() => addPhoto('camera')}
          style={[styles.photoBtn, { borderColor: t.borderStrong }]}>
          <Ionicons name="camera-outline" size={18} color={t.brand} />
          <AppText variant="label" tone="brand">
            {aiCheck ? 'Take photo · AI check' : 'Take photo'}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Choose a photo from your library')}
          onPress={() => addPhoto('library')}
          style={[styles.photoBtn, { borderColor: t.borderStrong }]}>
          <Ionicons name="images-outline" size={18} color={t.brand} />
        </Pressable>
      </View>
      {item.photo_check && !aiCheck ? (
        <Pressable accessibilityRole="button" onPress={askAi} style={styles.addNote}>
          <Ionicons name="sparkles-outline" size={18} color={t.brand} />
          <AppText variant="label" tone="brand">
            Turn on AI photo checks
          </AppText>
        </Pressable>
      ) : null}
      {busy ? (
        <AppText variant="caption" tone="muted">
          {inspection.photo.variables?.photoType ? 'Checking the photo…' : 'Saving…'}
        </AppText>
      ) : null}
      {failed ? (
        <AppText variant="caption" tone="stop">
          {!photoUris.includes(failed.uri)
            ? 'The photo was not saved. Your phone’s storage may be full.'
            : outOfChecks(inspection.photo.error)
              ? 'Photo saved. You’ve used this month’s free AI photo checks.'
              : tr('Photo saved, but the AI check failed: {error}', { error: tr(errorText(inspection.photo.error)) })}
        </AppText>
      ) : null}
      {unchecked.length && !busy ? (
        <View>
          <AppText variant="label" tone="caution">
            {plural(unchecked.length, 'The AI hasn’t looked at this photo yet.', 'The AI hasn’t looked at {n} of these photos yet.')}
          </AppText>
          <Pressable accessibilityRole="button" onPress={checkSaved} style={styles.addNote}>
            <Ionicons name="refresh" size={18} color={t.brand} />
            <AppText variant="label" tone="brand">
              Check with AI now
            </AppText>
          </Pressable>
        </View>
      ) : null}
      {inspection.car.data ? (
        <PhotoResults checks={checks} inspection={inspection} applicable={applicable} car={inspection.car.data} />
      ) : null}

      {noteOpen ? (
        <TextInput
          value={noteText}
          onChangeText={(v) => {
            setNoteText(v);
            unsavedNote.current = v;
          }}
          onBlur={() => {
            inspection.note.mutate({ itemId: item.id, text: noteText });
            unsavedNote.current = null;
          }}
          placeholder={tr('What did you notice?')}
          placeholderTextColor={t.faint}
          multiline
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          accessibilityLabel={tr('Note')}
          style={[type.body, styles.note, { color: t.ink, borderColor: t.fieldBorder, backgroundColor: t.surface }]}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Add a note')}
          onPress={() => setNoteOpen(true)}
          style={styles.addNote}>
          <Ionicons name="create-outline" size={18} color={t.brand} />
          <AppText variant="label" tone="brand">
            Add a note
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

/** One check's page in the pager: scrolls on its own; while typing a note, the open page brings it above the keyboard. */
function ItemPage({ width, active, children }: { width: number; active: boolean; children: ReactNode }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useKeyboardShown(active ? () => scroll.current?.scrollToEnd({ animated: true }) : undefined);
  return (
    <ScrollView
      ref={scroll}
      style={{ width }}
      // The checks before and after are drawn too, off screen: VoiceOver would walk into them on the way to the answers.
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag">
      {children}
    </ScrollView>
  );
}

export default function InspectRoute() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: string }>();
  const quick = mode === 'quick';
  // Switching between quick and full starts at the first open check again.
  return <Inspect key={quick ? 'quick' : 'full'} id={id} quick={quick} />;
}

const DOUBLE_TAP_MS = 500;

function Inspect({ id, quick }: { id: string; quick: boolean }) {
  const t = useTheme();
  const inspection = useInspection(id);
  const { sections } = inspection;
  const entries = quick ? inspection.quick : inspection.entries;
  const records = inspection.answers.data ?? {};
  const answers = confirmedAnswers(records);
  const [chosen, setChosen] = useState<number | null>(null);
  // Each check is a page of a sideways-paging list: swipe left/right moves between checks (owner, phone test
  // 2026-11-25). Native iOS paging, so it plays well with scrolling inside a check and with edge-swipe back.
  const pager = useRef<FlatList<ChecklistEntry>>(null);
  const { width } = useWindowDimensions();
  // While typing a note: hide the answer bar (it would cover the note); the page brings the note up itself.
  const typing = useKeyboardShown();

  // Until the user moves, show the first unanswered item.
  const firstOpen = entries.findIndex((e) => !answers[e.item.id]);
  const index = chosen ?? (inspection.answers.isSuccess && entries.length ? (firstOpen === -1 ? 0 : firstOpen) : null);
  const [listOpen, setListOpen] = useState(false);
  const lastTap = useRef({ on: '', at: 0 });
  // Where a button is scrolling to: the page it passes on the way must not become the current one (tapping quickly
  // could then answer the check before it).
  const target = useRef<number | null>(null);
  // The check on screen after a swipe settles (more than half visible for a moment) becomes the current one, so
  // the answer bar always answers the check you see. Must stay the same object for the list's lifetime.
  const [pageWatch] = useState(() => ({
    viewabilityConfig: { itemVisiblePercentThreshold: 60, minimumViewTime: 120 },
    onViewableItemsChanged: ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
      const shown = viewableItems.find((v) => v.isViewable && v.index != null);
      if (shown?.index == null || (target.current !== null && shown.index !== target.current)) return;
      target.current = null;
      setChosen(shown.index);
    },
  }));

  // A far jump (All checks, section chips) restarts the pager at the target page: scrolling a virtualized list far
  // in one go can leave the new page undrawn (seen in the browser check), while opening at an index is reliable.
  const [pagerKey, setPagerKey] = useState(0);

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(entries.length - 1, i));
    if (index !== null && next === index) return;
    Keyboard.dismiss(); // saves an open note (on blur) before the page moves away
    setChosen(next);
    if (index !== null && Math.abs(next - index) === 1) {
      target.current = next;
      pager.current?.scrollToIndex({ index: next, animated: true });
    } else {
      target.current = null;
      setPagerKey((k) => k + 1);
    }
  };

  // Another check is open now, by a button or a swipe: VoiceOver only knows the button that was tapped.
  const open = index === null ? undefined : entries[index]?.item.title;
  const announced = useRef(open);
  useEffect(() => {
    if (announced.current && open && announced.current !== open) announce(open);
    announced.current = open;
  }, [open]);

  if (inspection.car.isPending || inspection.answers.isPending) return <LoadingState label="Building your checklist…" />;
  if (!inspection.car.data) return <CarMissing query={inspection.car} />;
  if (index === null || entries.length === 0) return <LoadingState label="Building your checklist…" />;

  const entry = entries[index];
  const section = sections.find((s) => s.entries.some((e) => e.item.id === entry.item.id))!;
  const p = progress(entries, answers);
  const isLast = index === entries.length - 1;
  const current = answers[entry.item.id] ?? null;
  const answeredHere = current === 'ok' || current === 'problem' || current === 'not_sure';

  // Your own car has no verdict to buy it or not: its checks lead to the selling plan.
  const selling = inspection.car.data.purpose === 'sell';
  const toVerdict = () => router.push({ pathname: selling ? '/car/[id]/sell' : '/car/[id]/verdict', params: { id } });

  const onAnswer = (a: Answer) => {
    // A nervous double tap is one answer: the second tap must not clear it again.
    const tap = `${entry.item.id}:${a}`;
    if (lastTap.current.on === tap && Date.now() - lastTap.current.at < DOUBLE_TAP_MS) return;
    lastTap.current = { on: tap, at: Date.now() };
    const same = answers[entry.item.id] === a;
    setChosen(index); // stay on this item even though it's no longer the first unanswered one
    inspection.answer.mutate({ itemId: entry.item.id, value: same ? null : a });
    // Tapping the selected answer again clears it. Only "Skip" moves on by itself; after any other answer we stay,
    // so the user can still add a note or a photo (owner, phone test 2026-11-19), and Next item is the way on.
    if (!same && !isLast && a === 'skip') setTimeout(() => goTo(index + 1), 220);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: quick ? tr('Quick check ({n} points)', { n: entries.length }) : tr('Inspection'),
          headerRight: () => (
            // A small traffic light makes the way to the verdict easy to spot (owner, phone test 2026-11-19).
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr(selling ? 'See the plan' : 'See the verdict')}
              onPress={toVerdict}
              hitSlop={10}
              style={styles.verdictBtn}>
              {selling ? <Ionicons name="list-outline" size={20} color={t.brand} /> : <MiniSignal />}
              <AppText variant="bodyStrong" tone="brand">
                {selling ? 'Plan' : 'Verdict'}
              </AppText>
            </Pressable>
          ),
        }}
      />
      <View style={[styles.top, quick && styles.topQuick, { borderBottomColor: t.border }]}>
        {quick ? null : (
          <SectionChips
            inspection={inspection}
            answers={answers}
            currentSection={section.section.id}
            onJump={(sid) => goTo(entries.findIndex((e) => e.item.section === sid))}
          />
        )}
        <OverallBar
          checked={p.checked}
          total={p.total}
          quickOf={quick ? inspection.entries.length : undefined}
          onOpenList={() => (quick ? router.setParams({ mode: 'full' }) : setListOpen(true))}
        />
      </View>
      <FlatList
        key={pagerKey}
        ref={pager}
        style={{ flex: 1 }}
        data={entries}
        keyExtractor={(e) => e.item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        initialNumToRender={1}
        windowSize={3}
        maxToRenderPerBatch={2}
        // Pages show answers, notes and photo checks: redraw the visible ones when those change.
        extraData={[index, records, inspection.photoChecks.data, inspection.photo.status]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        viewabilityConfig={pageWatch.viewabilityConfig}
        onViewableItemsChanged={pageWatch.onViewableItemsChanged}
        onScrollBeginDrag={() => {
          target.current = null;
        }}
        onScrollToIndexFailed={() => {}}
        renderItem={({ item: e, index: i }) => {
          const s = sections.find((x) => x.entries.some((y) => y.item.id === e.item.id))!;
          return (
            <ItemPage width={width} active={i === index}>
              <ItemCard
                entry={e}
                record={records[e.item.id]}
                checks={(inspection.photoChecks.data ?? []).filter((c) => c.itemId === e.item.id)}
                inspection={inspection}
                sectionTitle={s.section.title}
                position={
                  quick
                    ? tr('{n} of {total}', { n: i + 1, total: entries.length })
                    : tr('{n} of {total}', { n: s.entries.findIndex((y) => y.item.id === e.item.id) + 1, total: s.entries.length })
                }
              />
            </ItemPage>
          );
        }}
      />
      <AllChecksSheet
        visible={listOpen}
        sections={sections}
        answers={answers}
        currentItemId={entry.item.id}
        onPick={(itemId) => {
          setListOpen(false);
          goTo(entries.findIndex((e) => e.item.id === itemId));
        }}
        onClose={() => setListOpen(false)}
      />
      {typing ? null : (
        <SafeAreaView edges={{ bottom: 'maximum' }} style={[styles.bottom, { backgroundColor: t.surface, borderTopColor: t.border }]}>
          {answeredHere ? (
            <AppText variant="caption" tone="muted" align="center">
              {current === 'problem'
                ? 'Saved as a problem. Add a photo or a note above if you like, then go on.'
                : current === 'not_sure'
                  ? 'Saved as not sure. Add a note if you like, then go on.'
                  : 'Saved as OK. Add a note if you like, then go on.'}
            </AppText>
          ) : null}
          <AnswerBar value={current} onChange={onAnswer} />
          <View style={styles.nav}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Previous item')}
              disabled={index === 0}
              onPress={() => goTo(index - 1)}
              style={[styles.navBtn, { opacity: index === 0 ? 0.3 : 1 }]}>
              <Ionicons name="chevron-back" size={22} color={t.ink} />
              <AppText variant="label">Back</AppText>
            </Pressable>
            {isLast || p.checked === p.total ? (
              <View style={{ flex: 1 }}>
                <Button label={selling ? 'See the plan' : 'See the verdict'} icon="arrow-forward" onPress={toVerdict} />
              </View>
            ) : answeredHere ? (
              // We stay on this item after an answer (for a photo or note): make the way on unmissable.
              <View style={{ flex: 1 }}>
                <Button label="Next item" icon="arrow-forward" onPress={() => goTo(index + 1)} />
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Next item')}
                onPress={() => goTo(index + 1)}
                style={styles.navBtn}>
                <AppText variant="label">Next</AppText>
                <Ionicons name="chevron-forward" size={22} color={t.ink} />
              </Pressable>
            )}
          </View>
        </SafeAreaView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  verdictBtn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: minTouch, paddingHorizontal: space.xs },
  top: { borderBottomWidth: hairline, paddingBottom: space.sm },
  topQuick: { paddingTop: space.sm },
  chips: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    minHeight: minTouch,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  overall: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  allBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: minTouch,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  segments: { flex: 1, flexDirection: 'row', gap: 2 },
  segment: { flex: 1, height: 6, borderRadius: 1.5 },
  content: { padding: space.xl, paddingBottom: space.xxxl },
  card: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  headText: { flex: 1, gap: space.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  stepNum: { width: 18, textAlign: 'center' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  thumb: { width: 76, height: 76, borderRadius: radius.sm, borderWidth: 1 },
  thumbBusy: { alignItems: 'center', justifyContent: 'center' },
  photoButtons: { flexDirection: 'row', gap: space.sm },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: minTouch,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  results: { gap: space.sm },
  modelNotes: { borderRadius: radius.md, padding: space.md, gap: space.sm },
  note: { minHeight: 80, borderWidth: 1, borderRadius: radius.md, padding: space.md, textAlignVertical: 'top' },
  addNote: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: minTouch },
  bottom: { borderTopWidth: hairline, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm, gap: space.sm },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingBottom: space.xs },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: minTouch, paddingHorizontal: space.sm },
});
