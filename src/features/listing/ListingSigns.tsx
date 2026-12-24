// What the ad check found: the overall tag, then each warning sign with the words that raised it and what to ask.
import { View } from 'react-native';

import { quoted, tr } from '@/core/i18n/i18n';
import { isUnreadable } from '@/core/listing/adLanguage';
import { listingOverall, type ListingFlagMatch } from '@/core/listing/matchListingFlags';
import { formatNumber, money } from '@/core/region';
import { AppText } from '@/design/components/AppText';
import { Divider } from '@/design/components/Row';
import { Tag } from '@/design/components/Tag';
import { space } from '@/design/tokens';
import { FLAG_COLOR, flagTagLabel } from '@/features/car/listingFlagStyle';

import type { ListingFill } from './ListingBox';

const OVERALL = {
  looks_normal: { label: 'Looks normal', color: 'go', icon: 'checkmark-circle' },
  ask_questions: { label: 'Ask questions', color: 'caution', icon: 'help-circle' },
  possible_scam: { label: 'Possible scam', color: 'stop', icon: 'warning' },
} as const;

/** "8.500 € · 180.000 km" */
export const fillText = (f: ListingFill): string =>
  [
    f.askingPrice != null ? money(f.askingPrice) : null,
    f.mileage != null ? `${formatNumber(f.mileage)} ${f.mileageUnit ?? ''}`.trim() : null,
  ]
    .filter(Boolean)
    .join(' · ');

/** The result in a few words, for VoiceOver: the button that was tapped is gone by then. */
export const listingResult = (matches: readonly ListingFlagMatch[], text: string): string => {
  const overall = listingOverall(matches);
  return isUnreadable(text) && overall !== 'possible_scam' ? 'We can’t read this ad' : OVERALL[overall].label;
};

export function ListingSigns({ matches, text, note }: { matches: readonly ListingFlagMatch[]; text: string; note?: string | null }) {
  const overall = listingOverall(matches);
  // Never a green "Looks normal" on words the app can't read.
  const foreign = isUnreadable(text) && overall !== 'possible_scam';
  return (
    <>
      {foreign ? (
        <Tag label="We can’t read this ad" color="slate" icon="language-outline" />
      ) : (
        <Tag label={OVERALL[overall].label} color={OVERALL[overall].color} icon={OVERALL[overall].icon} />
      )}
      {note ? (
        <AppText variant="label" tone="muted" raw>
          {note}
        </AppText>
      ) : null}
      {foreign ? (
        <AppText variant="label" tone="muted">
          We only know the warning words in English, Romanian and German. Translate the ad with your phone and paste the translation here.
        </AppText>
      ) : matches.length === 0 ? (
        <AppText variant="label" tone="muted">
          No common warning signs in the ad. Still meet in a safe place and see the title before you pay.
        </AppText>
      ) : null}
      {matches.map((m) => (
        <View key={m.flag.id} style={{ gap: space.xs }}>
          <Divider />
          <Tag label={flagTagLabel(m)} color={FLAG_COLOR[m.flag.severity]} />
          {m.matched.length ? (
            <AppText variant="bodyStrong" raw>
              {m.matched.map(quoted).join(', ')}
            </AppText>
          ) : null}
          <AppText variant="label">{m.flag.explanation}</AppText>
          <AppText variant="label" tone="brand">
            {tr('Ask: {question}', { question: tr(m.flag.ask_seller) })}
          </AppText>
        </View>
      ))}
      {matches.length ? (
        <AppText variant="caption" tone="muted">
          These are common warning signs, not proof of anything. Ask the seller about them.
        </AppText>
      ) : null}
    </>
  );
}
