// "About this model" (CLAUDE.md §20.2): strengths, commonly reported problems for the car's engine and year, buying
// tips. Data from data/models/*.json (AI-drafted, mechanic-reviewed); never a diagnosis of this particular car.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { getModel } from '@/core/data/knowledge';
import type { ModelProblem } from '@/core/data/knowledgeSchema';
import { getRepairCost } from '@/core/data/seed';
import { carOnPage, engineChangesProblems, engineFromDecode, findModelsByName, problemsFor } from '@/core/models/matchModels';
import { showRepairCosts } from '@/core/region';
import type { CarRecord } from '@/db/carsRepository';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { usd } from '@/design/components/CostRangeBar';
import { Divider } from '@/design/components/Row';
import { minTouch, space, useTheme } from '@/design/tokens';
import { useUpdateCar } from '@/hooks/useCars';
import { useRegion } from '@/hooks/useRegion';
import { SectionHead } from '@/design/components/SectionHead';
import { tr, trGen } from '@/core/i18n/i18n';

/** Severity as one plain word next to a colored dot (the dot is never the only signal, CLAUDE.md §12). */
const SEVERITY_WORD = { info: 'Good to know', minor: 'Minor', major: 'Major', critical: 'Serious' } as const;
const severityColor = (t: ReturnType<typeof useTheme>, s: keyof typeof SEVERITY_WORD) =>
  s === 'critical' ? t.stop : s === 'major' ? t.warn : s === 'minor' ? t.caution : t.slate;

export function ProblemRow({ problem, showCost }: { problem: ModelProblem; showCost: boolean }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const cost = problem.repair_cost_id ? getRepairCost(problem.repair_cost_id) : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={tr(problem.title)}
      accessibilityHint={open ? 'Hides details' : 'Shows what to check'}
      onPress={() => setOpen((x) => !x)}
      style={{ gap: space.sm }}>
      <View style={styles.problemHead}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {problem.title}
        </AppText>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.faint} />
      </View>
      <View
        style={styles.meta}
        accessible
        accessibilityLabel={`${tr(problem.frequency === 'common' ? 'Common' : 'Occasional')}, ${tr(SEVERITY_WORD[problem.severity])}`}>
        <View style={[styles.dot, { backgroundColor: severityColor(t, problem.severity) }]} />
        <AppText variant="caption" tone="muted">
          {tr(problem.frequency === 'common' ? 'Common' : 'Occasional')} · {tr(SEVERITY_WORD[problem.severity])}
        </AppText>
      </View>
      {open ? (
        <View style={{ gap: space.xs }}>
          <AppText variant="overline" tone="muted">
            Signs
          </AppText>
          {problem.symptoms.map((x, i) => (
            <AppText key={i} variant="label">
              • {x}
            </AppText>
          ))}
          <AppText variant="overline" tone="muted">
            What to check
          </AppText>
          {problem.what_to_check.map((x, i) => (
            <View key={i} style={styles.tip}>
              <Ionicons name="checkmark" size={16} color={t.go} style={{ marginTop: 1 }} />
              <AppText variant="label" style={{ flex: 1 }}>
                {x}
              </AppText>
            </View>
          ))}
          {showCost && cost ? (
            <AppText variant="caption" tone="muted">
              {tr('If it needs fixing: {name}, typically {low}–{high} in the US.', {
                name: tr(cost.name),
                low: usd(cost.low),
                high: usd(cost.high),
              })}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

export function ModelCard({ car }: { car: CarRecord }) {
  const t = useTheme();
  const region = useRegion();
  const update = useUpdateCar(car.id);
  const [showOther, setShowOther] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const page = car.modelId ? getModel(car.modelId) : undefined;
  // The same page under this car's own name ("Skoda Citigo", "GLA H247"), when the page covers sister cars.
  const model = page ? carOnPage(page, car.make, car.model) : undefined;

  if (!model || model.not_listed) {
    // A model page may fit (then the user picks the generation); otherwise say plainly we have none for it yet
    // (cars picked by name from the full make/model list, e.g. a Chery Tiggo 7 Pro).
    const pageMayFit = !model && findModelsByName(car.make, car.model, car.year).length > 0;
    return (
      <View style={styles.section}>
        <SectionHead icon="construct-outline" color={t.faint} title="Known problems" />
        <Card>
          <AppText variant="label">
            {pageMayFit
              ? 'Choose the exact model to see its common problems and what to check.'
              : 'We don’t have known problems for this model yet. The inspection still covers what matters on any car.'}
          </AppText>
          <Button
            label={pageMayFit ? 'Choose the model' : 'Choose a different model'}
            kind={pageMayFit ? 'secondary' : 'ghost'}
            icon="list-outline"
            onPress={() => router.push({ pathname: '/add/model', params: { carId: car.id } })}
          />
        </Card>
      </View>
    );
  }

  if (model.too_new) {
    // A brand-new generation: honest about it, no problems invented (owner, 2026-12-21).
    return (
      <View style={styles.sections}>
        <View style={styles.section}>
          <SectionHead
            icon="construct-outline"
            color={t.faint}
            title="Known problems"
            sub={`${model.make} ${model.model} ${trGen(model.generation)}`.trim()}
          />
          <Card>
            <AppText variant="bodyStrong">Too new for known problems</AppText>
            <AppText variant="label" tone="muted">
              {tr(
                'This generation came out in {year}. Problems show up after a few years on the road, so we don’t list any yet. The inspection still covers what matters on any car.',
                { year: model.years[0] },
              )}
            </AppText>
          </Card>
        </View>
        <BuyingTips tips={model.buying_tips} />
      </View>
    );
  }

  // The engine the user chose, else the one the VIN decode points to (size + fuel), else none.
  const chosen = model.engines.find((e) => e.id === car.engineId) ?? null;
  const fromVin = chosen ? null : engineFromDecode(model, car.powertrain, car.engineDesc);
  const engine = chosen ?? fromVin;
  const { relevant, other } = problemsFor(model, engine?.id ?? null, car.year);
  const fuelEngines = model.engines.filter((e) => e.fuel === car.powertrain);
  const chooseFrom = fuelEngines.length ? fuelEngines : model.engines;
  const showCost = showRepairCosts(region);
  // Only ask "which engine?" when the answer changes the problems we show.
  const engineMatters = engineChangesProblems(model);
  const picking = choosing || (!engine && engineMatters);

  const amber = t.scheme === 'light' ? '#B45309' : t.lane;
  return (
    <View style={styles.sections}>
      <View style={styles.section}>
        <SectionHead
          icon="construct-outline"
          color={relevant.length ? amber : t.faint}
          title={engine ? 'Known for this engine' : 'Known for this model'}
          sub={tr('{model}: commonly reported, not a diagnosis of this car', {
            model: `${model.make} ${model.model} ${trGen(model.generation)}`.trim(),
          })}
        />
        <Card>
          {picking ? (
            <View style={{ gap: space.sm }}>
              <AppText variant="label">{engineMatters ? 'Which engine? Problems differ a lot between engines.' : 'Which engine?'}</AppText>
              <ChoiceChips
                label="Engine"
                choices={chooseFrom.map((e) => ({ value: e.id, label: e.name }))}
                value={engine?.id ?? null}
                onChange={(id) => {
                  update.mutate({ engineId: id });
                  setChoosing(false);
                }}
              />
            </View>
          ) : engine ? (
            <View style={styles.engineRow}>
              <Ionicons name="cog-outline" size={16} color={t.muted} />
              <AppText variant="label" tone="muted" style={{ flex: 1 }}>
                {fromVin ? tr('{name} (from the VIN)', { name: trGen(engine.name) }) : trGen(engine.name)}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Change the engine')}
                onPress={() => setChoosing(true)}
                style={styles.change}>
                <AppText variant="label" tone="brand">
                  Change
                </AppText>
              </Pressable>
            </View>
          ) : (
            <AppText variant="caption" tone="muted">
              Same common problems for every engine of this model.
            </AppText>
          )}
          {relevant.length ? null : <AppText variant="label">No commonly reported problems listed for this engine and year.</AppText>}
          {relevant.map((p) => (
            <View key={p.id} style={{ gap: space.md }}>
              <Divider />
              <ProblemRow problem={p} showCost={showCost} />
            </View>
          ))}
          {showOther
            ? other.map((p) => (
                <View key={p.id} style={{ gap: space.md }}>
                  <Divider />
                  <ProblemRow problem={p} showCost={showCost} />
                </View>
              ))
            : null}
          {other.length ? (
            <>
              <Divider />
              <Pressable accessibilityRole="button" onPress={() => setShowOther((x) => !x)} style={styles.more}>
                <AppText variant="label" tone="brand">
                  {showOther ? 'Hide other engines and years' : tr('{n} more for other engines and years', { n: other.length })}
                </AppText>
              </Pressable>
            </>
          ) : null}
        </Card>
      </View>

      {model.strengths.length ? (
        <View style={styles.section}>
          <SectionHead icon="checkmark" color={t.go} title="Strengths" />
          <Card>
            {model.strengths.map((x, i) => (
              <View key={i} style={styles.tip}>
                <Ionicons name="checkmark-circle" size={16} color={t.go} style={{ marginTop: 1 }} />
                <AppText variant="label" style={{ flex: 1 }}>
                  {x}
                </AppText>
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      <BuyingTips tips={model.buying_tips} />
    </View>
  );
}

function BuyingTips({ tips }: { tips: readonly string[] }) {
  const t = useTheme();
  if (!tips.length) return null;
  return (
    <View style={styles.section}>
      <SectionHead icon="bulb-outline" color={t.brand} title="Buying tips" />
      <Card>
        {tips.map((x, i) => (
          <View key={i} style={styles.tip}>
            <Ionicons name="arrow-forward" size={15} color={t.brand} style={{ marginTop: 2 }} />
            <AppText variant="label" style={{ flex: 1 }}>
              {x}
            </AppText>
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: space.xl },
  section: { gap: space.md },
  tip: { flexDirection: 'row', gap: space.sm },
  more: { minHeight: minTouch, justifyContent: 'center' },
  problemHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: -2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  engineRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  change: { minHeight: minTouch, minWidth: minTouch, justifyContent: 'center', paddingHorizontal: space.sm },
});
