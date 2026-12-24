// Diagnose (CLAUDE.md §20.2): look up an error code, or describe what the car is doing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SYMPTOMS } from '@/core/data/knowledge';
import { CODE_PATTERN, codesIn, normalizeCode, searchCodes, searchSymptoms } from '@/core/diagnose/codes';
import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider, Row } from '@/design/components/Row';
import { NightPanel } from '@/design/components/NightPanel';
import { SectionHead } from '@/design/components/SectionHead';
import { Screen } from '@/design/components/Screen';
import { Tag } from '@/design/components/Tag';
import { radius, space, useTheme } from '@/design/tokens';
import { type } from '@/design/typography';
import { tr } from '@/core/i18n/i18n';
import { partsCarToParams } from '@/core/parts/params';
import { partsCarTitle } from '@/core/parts/parts';
import { PartsEntryCard } from '@/features/parts/PartsUi';
import { useLastPartsCar } from '@/features/parts/usePartsCar';
import { openLookUp } from '@/features/model/openLookUp';
import { router } from '@/navigation';

const CATEGORY_ICON: Record<
  string,
  | 'warning-outline'
  | 'pulse-outline'
  | 'volume-high-outline'
  | 'cloud-outline'
  | 'water-outline'
  | 'key-outline'
  | 'speedometer-outline'
  | 'settings-outline'
  | 'flash-outline'
> = {
  'Warning lights': 'warning-outline',
  'Shaking & vibration': 'pulse-outline',
  Noises: 'volume-high-outline',
  'Smoke & smells': 'cloud-outline',
  Leaks: 'water-outline',
  Starting: 'key-outline',
  Driving: 'speedometer-outline',
  Gearbox: 'settings-outline',
  'Climate & electrical': 'flash-outline',
};

export default function DiagnoseScreen() {
  const t = useTheme();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchCodes(query), [query]);
  const symptomHits = useMemo(() => searchSymptoms(query), [query]);
  const exact = normalizeCode(query);
  // Full codes we have no page text for still open: the page says how to look them up.
  const typedCodes = CODE_PATTERN.test(exact) ? [exact] : codesIn(query);
  const unknownCodes = typedCodes.filter((code) => !results.some((r) => r.code === code));
  const categories = useMemo(() => [...new Set(SYMPTOMS.map((s) => s.category))], []);

  const lastParts = useLastPartsCar();
  // One symptom group open at a time (a grid of lamps instead of nine long boxed lists).
  const [openCat, setOpenCat] = useState<string>(categories[0]);

  const openCode = (code: string) => router.push({ pathname: '/diagnose/code/[code]', params: { code } });

  return (
    <Screen>
      <NightPanel style={styles.hero}>
        <AppText variant="hero" tone="onNight" accessibilityRole="header">
          What’s wrong with the car?
        </AppText>
        <AppText tone="onNightMuted">Look up an error code, or answer a few questions about what the car is doing.</AppText>
        <View style={[styles.search, { backgroundColor: t.nightRaised, borderColor: query ? t.lane : t.nightRaised }]}>
          <Ionicons name="search" size={18} color={t.onNightMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('P0301 or “shakes”')}
            placeholderTextColor={t.onNightMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => CODE_PATTERN.test(exact) && openCode(exact)}
            accessibilityLabel={tr('Search error codes')}
            style={[query ? type.mono : type.body, { flex: 1, minWidth: 0, color: t.onNight, paddingVertical: space.md, minHeight: 48 }]}
          />
        </View>
      </NightPanel>
      {query.trim() ? (
        <Card>
          {symptomHits.map((sy, i) => (
            <Fragment key={sy.id}>
              {i > 0 ? <Divider /> : null}
              <Row
                icon={CATEGORY_ICON[sy.category] ?? 'help-circle-outline'}
                title={sy.title}
                subtitle={sy.category}
                onPress={() => router.push({ pathname: '/diagnose/symptom/[id]', params: { id: sy.id } })}
              />
            </Fragment>
          ))}
          {symptomHits.length && (results.length || unknownCodes.length) ? <Divider /> : null}
          {unknownCodes.map((code, i) => (
            <Fragment key={code}>
              {i > 0 ? <Divider /> : null}
              <Row icon="search-outline" title={tr('Look up {code}', { code })} onPress={() => openCode(code)} />
            </Fragment>
          ))}
          {results.map((c, i) => (
            <Fragment key={c.code}>
              {i > 0 || unknownCodes.length ? <Divider /> : null}
              <Row title={`${c.code} · ${tr(c.title)}`} subtitle={c.system} onPress={() => openCode(c.code)} />
            </Fragment>
          ))}
          {!results.length && !symptomHits.length && !unknownCodes.length ? (
            <AppText variant="label" tone="muted">
              {/\b(spn|fmi)\b/i.test(query)
                ? 'SPN and FMI numbers are codes of trucks and buses. We only cover cars: their codes look like P0301.'
                : /\d{2}/.test(query)
                  ? 'No code matches. Type the code exactly as the reader shows it (e.g. P0420), or describe the problem below.'
                  : 'Nothing found. Try one simple word, like “noise”, “smell” or “brakes”, or pick a group below.'}
            </AppText>
          ) : null}
        </Card>
      ) : null}
      <AppText variant="title" accessibilityRole="header" style={{ marginTop: space.xs }}>
        Or describe what’s happening
      </AppText>
      <View style={styles.grid} accessibilityRole="tablist">
        {categories.map((cat) => {
          const on = cat === openCat;
          const urgent = SYMPTOMS.some((s) => s.category === cat && s.urgency_hint === 'stop_now');
          return (
            <Pressable
              key={cat}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={tr(cat)}
              onPress={() => setOpenCat(cat)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: on ? t.tint.brand : t.surface, borderColor: on ? t.brand : t.border, opacity: pressed ? 0.8 : 1 },
              ]}>
              <View style={[styles.tileLamp, { backgroundColor: t.night, borderColor: t.nightRaised }]}>
                <Ionicons name={CATEGORY_ICON[cat] ?? 'help-circle-outline'} size={19} color={t.lane} />
                {urgent ? <View style={[styles.urgentDot, { backgroundColor: t.stop, borderColor: t.night }]} /> : null}
              </View>
              <AppText variant="label" align="center" numberOfLines={2} style={on ? { color: t.text.brand } : undefined}>
                {cat}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.category}>
        <SectionHead icon={CATEGORY_ICON[openCat] ?? 'help-circle-outline'} color={t.lane} title={openCat} />
        <Card>
          {SYMPTOMS.filter((s) => s.category === openCat).map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 ? <Divider /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr(s.title) + (s.urgency_hint === 'stop_now' ? `. ${tr('Urgent')}` : '')}
                onPress={() => router.push({ pathname: '/diagnose/symptom/[id]', params: { id: s.id } })}
                style={({ pressed }) => [styles.symptom, pressed && { opacity: 0.7 }]}>
                <AppText variant="bodyStrong" style={{ flex: 1 }}>
                  {s.title}
                </AppText>
                {s.urgency_hint === 'stop_now' ? <Tag label="Urgent" color="stop" icon="warning" /> : null}
                <Ionicons name="chevron-forward" size={18} color={t.faint} />
              </Pressable>
            </Fragment>
          ))}
          {openCat === 'Warning lights' ? (
            <AppText variant="caption" tone="muted">
              Check-engine light on? A cheap OBD2 reader (about $20) or any parts store can read the code. Then search it above.
            </AppText>
          ) : null}
        </Card>
      </View>

      <Card>
        <Row icon="book-outline" title="Look up a model" subtitle="See if your car is known for it" onPress={openLookUp} />
      </Card>
      <PartsEntryCard
        title="Parts for my car"
        subtitle={
          lastParts.data
            ? tr('{car}: brakes, battery, filters and more, from budget to premium.', { car: partsCarTitle(lastParts.data) })
            : 'Brakes, battery, filters and more: well-known brands, from budget to premium.'
        }
        onPress={() =>
          lastParts.data
            ? router.push({ pathname: '/parts', params: partsCarToParams(lastParts.data) })
            : router.push({ pathname: '/add/model', params: { for: 'parts' } })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md,
  },
  category: { gap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    // Three per row on every phone width.
    width: '31.5%',
    flexGrow: 1,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  tileLamp: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  urgentDot: { position: 'absolute', top: -3, right: -3, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  symptom: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
});
