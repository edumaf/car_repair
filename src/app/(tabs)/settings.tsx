import Constants from 'expo-constants';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Linking, Platform, Switch, View } from 'react-native';

import { quotaClient } from '@/core/api/clients';
import { APP_NAME } from '@/core/appName';
import { availableModes, getApiMode, onApiModeChange, type ApiMode } from '@/core/api/mode';
import { signOutLocal } from '@/core/api/supabase';
import { MANAGE_SUBSCRIPTIONS_URL, PRIVACY_URL, REFUND_URL, SUPPORT_EMAIL, TERMS_URL } from '@/core/legal';
import { CHECKLIST_ITEMS, DATA_VERSION, LISTING_FLAGS, REPAIR_COSTS } from '@/core/data/seed';
import { SELF_CHECK_DISCLAIMER } from '@/core/verdict/strings';
import { showAlert } from '@/design/alert';
import { AppText } from '@/design/components/AppText';
import { Card } from '@/design/components/Card';
import { Divider, Row } from '@/design/components/Row';
import { Screen } from '@/design/components/Screen';
import { ChoiceChips } from '@/design/components/ChoiceChips';
import { Tag } from '@/design/components/Tag';
import { REGIONS } from '@/core/region';
import { saveApiMode, saveFlag, saveLang, saveRegion, wipeLocalData } from '@/db/db';
import { LANG_NAMES, LANGS, tr } from '@/core/i18n/i18n';
import { useLang } from '@/hooks/useLang';
import { Button } from '@/design/components/Button';
import { space, useTheme } from '@/design/tokens';
import { usePremium } from '@/hooks/usePremium';
import { deleteAllPhotos } from '@/media/photos';
import { useRegion } from '@/hooks/useRegion';
import { resetAnalytics, track } from '@/analytics/analytics';
import { AI_COMPANY } from '@/features/ai/askAi';
import { useFlags } from '@/hooks/useFlags';
import { router } from '@/navigation';

const MODE_LABEL: Record<ApiMode, string> = { mock: 'Sample cars (offline)', direct: 'Real NHTSA (dev)', live: 'Live backend' };
const MODE_HELP: Record<ApiMode, string> = {
  mock: 'Only the 6 sample cars work. No internet needed.',
  direct: 'Any real VIN works. The phone asks NHTSA directly (dev builds only). AI photo checks show sample results.',
  live: 'Everything goes through our backend.',
};

function ApiModePicker() {
  const [mode, setMode] = useState(getApiMode());
  useEffect(() => onApiModeChange(setMode), []);
  return (
    <>
      <ChoiceChips
        label="Data source"
        choices={availableModes().map((m) => ({ value: m, label: MODE_LABEL[m] }))}
        value={mode}
        onChange={(m) => saveApiMode(m)}
      />
      <AppText variant="caption" tone="muted">
        {MODE_HELP[mode]}
      </AppText>
    </>
  );
}

function LanguagePicker() {
  const lang = useLang();
  return (
    <ChoiceChips
      label="Language"
      choices={LANGS.map((l) => ({ value: l, label: LANG_NAMES[l] }))}
      value={lang}
      onChange={(l) => {
        saveLang(l);
        // The screens are redrawn in the new language; come back here.
        setTimeout(() => router.navigate('/settings'), 0);
      }}
    />
  );
}

function RegionPicker() {
  const region = useRegion();
  return (
    <Card>
      <LanguagePicker />
      <ChoiceChips label="Your region" choices={REGIONS} value={region} onChange={(r) => saveRegion(r)} />
      <AppText variant="caption" tone="muted">
        Sets units, currency and history links. US repair prices show only in the US. Prices you already wrote aren’t converted.
      </AppText>
    </Card>
  );
}

function PremiumCard() {
  const premium = usePremium();
  return (
    <Card>
      <Row
        icon={premium ? 'checkmark-circle' : 'lock-closed-outline'}
        title={premium ? 'Premium is active' : 'Free plan'}
        subtitle={
          premium
            ? 'Unlimited inspections, up to 60 AI photos a day'
            : 'Every month: 1 full check and 10 AI photos. Reports are always free.'
        }
        onPress={premium ? undefined : () => router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } })}
      />
      <Divider />
      <Row
        icon="refresh"
        title="Restore purchases"
        onPress={() => showAlert('Nothing to restore yet', 'Purchases arrive with the test build.')}
      />
      {/* Whoever paid must not have to search for the way out. Both are Apple's own pages. */}
      {premium && Platform.OS === 'ios' ? (
        <>
          <Divider />
          <Row
            icon="card-outline"
            title="Manage or cancel the subscription"
            subtitle="The 30-day pass has nothing to cancel: it ends by itself."
            onPress={() => Linking.openURL(MANAGE_SUBSCRIPTIONS_URL).catch(() => undefined)}
          />
          <Divider />
          <Row
            icon="cash-outline"
            title="Ask Apple for a refund"
            subtitle="Apple takes the payments, so Apple decides."
            onPress={() => Linking.openURL(REFUND_URL).catch(() => undefined)}
          />
        </>
      ) : null}
    </Card>
  );
}

function DataCard() {
  const t = useTheme();
  const qc = useQueryClient();
  const flags = useFlags();
  const confirm = () =>
    showAlert('Delete all your data?', 'Every car, check, note and photo on this phone will be deleted. This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete everything',
        style: 'destructive',
        onPress: async () => {
          // Server first (usage counters + the anonymous account), so the session still exists to prove who we are.
          if (getApiMode() === 'live') {
            try {
              await quotaClient.deleteServerData();
            } catch {
              showAlert(
                'Couldn’t reach our server',
                'Your data on this phone can still be deleted. Try again later to delete the server copy too.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete on this phone', style: 'destructive', onPress: wipeLocal },
                ],
              );
              return;
            }
          }
          await wipeLocal();
        },
      },
    ]);
  const wipeLocal = async () => {
    try {
      await signOutLocal();
      await wipeLocalData();
      deleteAllPhotos();
    } catch {
      return showAlert('Not everything was deleted', 'Close the app, open it again and tap “Delete all my data” once more.');
    }
    track('data_deleted', {});
    resetAnalytics();
    qc.clear();
    router.replace('/onboarding');
  };
  return (
    <Card>
      <AppText variant="label" tone="muted">
        Cars, checks, notes and photos are stored only on this phone.
      </AppText>
      <Row
        icon="sparkles-outline"
        title="AI photo checks"
        subtitle={tr('The pictures you check go to {company}, whose AI reads them. We don’t keep them.', { company: AI_COMPANY })}
        right={
          <Switch
            value={flags.aiAllowed === true}
            onValueChange={(on) => saveFlag('aiAllowed', on)}
            trackColor={{ true: t.brand }}
            accessibilityLabel={tr('AI photo checks')}
          />
        }
      />
      <Row
        icon="stats-chart-outline"
        title="Share anonymous usage stats"
        subtitle="Which screens and buttons are used. Never VINs, prices, text or photos."
        right={
          <Switch
            value={!flags.analyticsOff}
            onValueChange={(on) => saveFlag('analyticsOff', !on)}
            trackColor={{ true: t.brand }}
            accessibilityLabel={tr('Share anonymous usage stats')}
          />
        }
      />
      <Button label="Delete all my data" kind="danger" icon="trash-outline" onPress={confirm} />
    </Card>
  );
}

/** Whose data the app uses, as their licences ask: one tap away, so the page isn't a wall of small print. */
function DataSources() {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      <Row
        icon="library-outline"
        title="Data sources and licences"
        right={<Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={t.faint} />}
        onPress={() => setOpen((x) => !x)}
      />
      {open ? (
        <>
          <AppText variant="caption" tone="muted">
            Recall, complaint and rating data: U.S. National Highway Traffic Safety Administration (NHTSA).
          </AppText>
          <AppText variant="caption" tone="muted">
            Outside the US: recall alerts from the European Commission’s Safety Gate, © European Union. Yearly inspection results contain
            public sector information (DVSA, UK) licensed under the Open Government Licence v3.0.
          </AppText>
        </>
      ) : null}
    </View>
  );
}

/** The pages Apple asks for; a row appears once its page exists. */
function LegalRows() {
  const rows = [
    { icon: 'lock-closed-outline', title: 'Privacy policy', url: PRIVACY_URL },
    { icon: 'document-text-outline', title: 'Terms of use', url: TERMS_URL },
    { icon: 'mail-outline', title: 'Contact us', url: SUPPORT_EMAIL && `mailto:${SUPPORT_EMAIL}` },
  ] as const;
  return rows
    .filter((r) => r.url)
    .map((r) => <Row key={r.title} icon={r.icon} title={r.title} onPress={() => Linking.openURL(r.url).catch(() => undefined)} />);
}

/** A group label above a card, like the iPhone's own Settings (no capitals inside the cards). */
function Group({ title }: { title: string }) {
  return (
    <AppText variant="overline" tone="muted" accessibilityRole="header" style={{ marginBottom: -space.sm, marginTop: space.xs }}>
      {title}
    </AppText>
  );
}

function SimulatePremium() {
  const t = useTheme();
  const premium = usePremium();
  return (
    <Row
      icon="star-outline"
      title="Simulate Premium"
      subtitle="Test Premium features in Expo Go"
      right={
        <Switch
          value={premium}
          onValueChange={(v) => saveFlag('simulatePremium', v)}
          trackColor={{ true: t.brand }}
          accessibilityLabel={tr('Simulate Premium')}
        />
      }
    />
  );
}

export default function SettingsScreen() {
  return (
    <Screen title="Settings">
      <Group title="Premium" />
      <PremiumCard />
      <Group title="Language and region" />
      <RegionPicker />
      <Group title="Your data" />
      <DataCard />
      <Group title="About" />
      <Card>
        <AppText variant="label">{SELF_CHECK_DISCLAIMER}</AppText>
        <AppText variant="caption" tone="muted">
          AI photo findings can be wrong. Not a vehicle history report. Not affiliated with NHTSA or any manufacturer.
        </AppText>
        <DataSources />
        <LegalRows />
      </Card>

      {__DEV__ ? (
        <>
          <Group title="Developer (dev builds only)" />
          <Card>
            <Row
              icon="color-palette-outline"
              title="Design preview"
              subtitle="Colors, type and signature components"
              onPress={() => router.push('/dev/design')}
            />
            <Divider />
            <ApiModePicker />
            <Divider />
            <SimulatePremium />
            <Divider />
            <Row
              icon="refresh-circle-outline"
              title="Show the welcome again"
              onPress={() => saveFlag('onboardingDone', false).then(() => router.replace('/onboarding'))}
            />
            <Divider />
            <Row
              icon="albums-outline"
              title={`Seed data v${DATA_VERSION}`}
              subtitle={`${CHECKLIST_ITEMS.length} checklist items · ${REPAIR_COSTS.length} repair costs · ${LISTING_FLAGS.length} listing flags`}
              right={<Tag label="Valid" color="go" icon="checkmark-circle" />}
            />
          </Card>
        </>
      ) : null}

      <AppText variant="caption" tone="faint" align="center" raw>
        {APP_NAME} {Constants.expoConfig?.version ?? ''}
      </AppText>
    </Screen>
  );
}
