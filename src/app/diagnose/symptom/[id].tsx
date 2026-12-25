// Guided symptom flow: a few questions, then likely causes, urgency and what you can check (CLAUDE.md §20.2).
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { toGarage } from '@/features/car/CarMissing';
import { getSymptom } from '@/core/data/knowledge';
import { outcomeUrgency } from '@/core/diagnose/codes';
import { announce } from '@/design/announce';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ErrorState } from '@/design/components/States';
import { minTouch, radius, space, useTheme } from '@/design/tokens';
import { CauseList, DIAGNOSE_DISCLAIMER, StopIf, UrgencyBanner } from '@/features/diagnose/Diagnosis';
import { tr } from '@/core/i18n/i18n';

export default function SymptomFlow() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const symptom = getSymptom(id ?? '');
  const [path, setPath] = useState<string[]>(symptom ? [symptom.questions[0].id] : []);
  const [outcomeId, setOutcomeId] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  if (!symptom) return <ErrorState title="Not found" message="Go back and pick a symptom." action={toGarage} />;

  const question = symptom.questions.find((q) => q.id === path[path.length - 1]);
  const outcome = outcomeId ? symptom.outcomes.find((o) => o.id === outcomeId) : null;

  const choose = (next?: string, out?: string) => {
    Haptics.selectionAsync().catch(() => {});
    if (out) setOutcomeId(out);
    else if (next) setPath([...path, next]);
    announce(symptom.outcomes.find((o) => o.id === out)?.title ?? symptom.questions.find((q) => q.id === next)?.text);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const back = () => {
    if (outcomeId) setOutcomeId(null);
    else if (path.length > 1) setPath(path.slice(0, -1));
  };
  const restart = () => {
    setOutcomeId(null);
    setPath([symptom.questions[0].id]);
  };

  return (
    <ScrollView ref={scroll} style={{ backgroundColor: t.bg }} contentContainerStyle={styles.content}>
      <AppText variant="overline" tone="muted">
        {symptom.category}
      </AppText>
      <AppText variant="title" accessibilityRole="header">
        {symptom.title}
      </AppText>
      {symptom.urgency_hint === 'stop_now' && !outcome ? <UrgencyBanner urgency="stop_now" /> : null}

      {outcome ? (
        <>
          <AppText variant="heading" accessibilityRole="header">
            {outcome.title}
          </AppText>
          <UrgencyBanner urgency={outcomeUrgency(symptom.id, outcome.urgency)} advice={outcome.advice} />
          {outcome.stop_if ? <StopIf signs={outcome.stop_if} /> : null}
          {/* In an emergency what to do comes before why it happened. */}
          {outcome.see_mechanic && outcome.urgency === 'stop_now' ? <MechanicCard text={outcome.see_mechanic} title="What to do" /> : null}
          <CauseList causes={outcome.causes} />
          {outcome.see_mechanic && outcome.urgency !== 'stop_now' ? (
            <MechanicCard text={outcome.see_mechanic} title="A mechanic should look at this" />
          ) : outcome.see_mechanic_if.length ? (
            <Card>
              <AppText variant="overline" tone="muted">
                See a mechanic if
              </AppText>
              {outcome.see_mechanic_if.map((x, i) => (
                <MechanicNote key={i} text={x} />
              ))}
            </Card>
          ) : null}
          <AppText variant="caption" tone="muted">
            {DIAGNOSE_DISCLAIMER}
          </AppText>
          <Button label="Change my last answer" kind="secondary" icon="arrow-back" onPress={back} />
          <Button label="Start over" kind="ghost" onPress={restart} />
        </>
      ) : question ? (
        <>
          <AppText variant="overline" tone="muted">
            Question {path.length}
          </AppText>
          <AppText variant="heading" accessibilityRole="header">
            {question.text}
          </AppText>
          {question.options.map((o) => (
            <Pressable
              key={o.label}
              accessibilityRole="button"
              accessibilityLabel={tr(o.label)}
              onPress={() => choose(o.next, o.outcome)}
              style={({ pressed }) => [styles.option, { backgroundColor: pressed ? t.sunken : t.surface, borderColor: t.border }]}>
              <AppText variant="bodyStrong" style={{ flex: 1 }}>
                {o.label}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={t.faint} />
            </Pressable>
          ))}
          {path.length > 1 ? <Button label="Back" kind="ghost" icon="arrow-back" onPress={back} /> : null}
        </>
      ) : null}
    </ScrollView>
  );
}

function MechanicCard({ text, title }: { text: string; title: string }) {
  return (
    <Card>
      <AppText variant="overline" tone="muted">
        {title}
      </AppText>
      <MechanicNote text={text} />
    </Card>
  );
}

function MechanicNote({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={styles.bullet}>
      <Ionicons name="construct-outline" size={16} color={t.warn} style={{ marginTop: 2 }} />
      <AppText variant="label" style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.md, paddingBottom: space.xxxl },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: minTouch + 12,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  bullet: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
});
