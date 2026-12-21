// Diagnose (CLAUDE.md §20.2): look up an error code, or describe what the car is doing.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SYMPTOMS } from '@/core/data/knowledge';
import { CODE_PATTERN, normalizeCode, searchCodes, searchSymptoms } from '@/core/diagnose/codes';
import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider, Row } from '@/design/components/Row';
import { NightPanel } from '@/design/components/NightPanel';
import { SectionHead } from '@/design/components/SectionHead';
import { Screen } from '@/design/components/Screen';
import { radius, space, useTheme } from '@/design/tokens';
import { type } from '@/design/typography';
import { tr } from '@/core/i18n/i18n';
import { partsCarToParams } from '@/core/parts/params';
import { partsCarTitle } from '@/core/parts/parts';
import { PartsEntryCard } from '@/features/parts/PartsUi';
import { useLastPartsCar } from '@/features/parts/usePartsCar';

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
  const categories = useMemo(() => [...new Set(SYMPTOMS.map((s) => s.category))], []);

  const lastParts = useLastPartsCar();

  const openCode = (code: string) => router.push({ pathname: '/diagnose/code/[code]', params: { code } });

  return (
    <Screen>
      <NightPanel style={styles.hero}>
        <AppText variant="overline" tone="lane">
          Diagnose
        </AppText>
        <AppText variant="hero" tone="onNight" accessibilityRole="header">
          What’s wrong with the car?
        </AppText>
        <AppText tone="onNightMuted">Look up an error code, or answer a few questions about what the car is doing.</AppText>
        <View style={[styles.search, { backgroundColor: t.nightRaised, borderColor: query ? t.lane : t.nightRaised }]}>
          <Ionicons name="search" size={18} color={t.onNightMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('e.g. P0301, “misfire” or “shakes”')}
            placeholderTextColor={t.onNightMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={() => CODE_PATTERN.test(exact) && openCode(exact)}
            accessibilityLabel={tr('Search error codes')}
            style={[type.mono, { flex: 1, color: t.onNight, paddingVertical: space.md }]}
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
          {symptomHits.length && (results.length || CODE_PATTERN.test(exact)) ? <Divider /> : null}
          {CODE_PATTERN.test(exact) && !results.some((r) => r.code === exact) ? (
            <Row icon="search-outline" title={tr('Look up {code}', { code: exact })} onPress={() => openCode(exact)} />
          ) : null}
          {results.map((c, i) => (
            <Fragment key={c.code}>
              {i > 0 ? <Divider /> : null}
              <Row title={`${c.code} · ${tr(c.title)}`} subtitle={c.system} onPress={() => openCode(c.code)} />
            </Fragment>
          ))}
          {!results.length && !symptomHits.length && !CODE_PATTERN.test(exact) ? (
            <AppText variant="label" tone="muted">
              No code matches. Type the code exactly as the reader shows it (e.g. P0420), or describe the problem below.
            </AppText>
          ) : null}
        </Card>
      ) : null}
      <AppText variant="caption" tone="muted">
        Check-engine light on? You need the code first: plug a cheap OBD2 reader (about $20 / 100 lei) into the socket under the dashboard,
        or ask a parts store or mechanic to read it.
      </AppText>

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

      <AppText variant="title" accessibilityRole="header" style={{ marginTop: space.sm }}>
        Or describe what’s happening
      </AppText>
      {categories.map((cat) => (
        <View key={cat} style={styles.category}>
          <SectionHead icon={CATEGORY_ICON[cat] ?? 'help-circle-outline'} color={t.lane} title={cat} />
          <Card>
            {SYMPTOMS.filter((s) => s.category === cat).map((s, i) => (
              <Fragment key={s.id}>
                {i > 0 ? <Divider /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr(s.title)}
                  onPress={() => router.push({ pathname: '/diagnose/symptom/[id]', params: { id: s.id } })}
                  style={({ pressed }) => [styles.symptom, pressed && { opacity: 0.7 }]}>
                  <AppText variant="bodyStrong" style={{ flex: 1 }}>
                    {s.title}
                  </AppText>
                  {s.urgency_hint === 'stop_now' ? (
                    <Ionicons name="warning" size={18} color={t.stop} accessibilityLabel={tr('Urgent')} />
                  ) : null}
                  <Ionicons name="chevron-forward" size={18} color={t.faint} />
                </Pressable>
              </Fragment>
            ))}
          </Card>
        </View>
      ))}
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
  catHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  symptom: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
});
