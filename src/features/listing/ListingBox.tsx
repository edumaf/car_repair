// Where an ad goes in: paste its text, or have it read from screenshots (Premium: our server's AI reads them,
// CLAUDE.md §9). Used on a car's page and on the "Check an ad" page.
import { useState, type ReactNode } from 'react';

import { track } from '@/analytics/analytics';
import { listingClient } from '@/core/api/clients';
import { aiIsSample } from '@/core/api/mode';
import { ApiError } from '@/core/api/types';
import { tr } from '@/core/i18n/i18n';
import { listingFacts } from '@/core/listing/listingFacts';
import type { ListingOverall } from '@/core/listing/matchListingFlags';
import { cantCheck } from '@/core/listing/onlyLink';
import { currencyShown } from '@/core/region';
import { errorText, showAlert } from '@/design/alert';
import { askAi } from '@/features/ai/askAi';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { TextField } from '@/design/components/TextField';
import { usePremium } from '@/hooks/usePremium';
import { PhotoPermissionError, deleteTempImages, pickScreenshots } from '@/media/photos';
import { router } from '@/navigation';

/** Where the text came from: typed or pasted, read by AI, or the sample shown while our server is off. */
export type ReadFrom = 'ai' | 'sample' | null;
/** Price and mileage found in the ad. */
export type ListingFill = { askingPrice?: number; mileage?: number; mileageUnit?: 'mi' | 'km' };

/** What the ad's own words say (a price in another currency is left alone). */
export const factsOf = (text: string): ListingFill => {
  const { price, mileage, mileageUnit } = listingFacts(text, currencyShown());
  return { ...(price ? { askingPrice: price } : {}), ...(mileage ? { mileage, mileageUnit } : {}) };
};

export const trackListing = (overall: ListingOverall, readFrom: ReadFrom) =>
  track('listing_check_result', { overall, source: readFrom ? 'screenshot' : 'paste' });

export function ListingBox({
  text,
  onText,
  readFrom,
  onRead,
  onTyping,
  children,
}: {
  text: string;
  onText: (text: string) => void;
  readFrom: ReadFrom;
  /** Screenshots were read: the text, and the price and mileage found in them. */
  onRead: (text: string, from: ReadFrom, fields: ListingFill) => void;
  /** The box got the keyboard: bring it into view. */
  onTyping?: () => void;
  /** The button that checks the text, right under the box. */
  children: ReactNode;
}) {
  const premium = usePremium();
  const [reading, setReading] = useState(false);
  const why = cantCheck(text);
  const readScreenshots = async () => {
    if (!premium) {
      router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
      return;
    }
    if (!(await askAi())) return;
    let uris: string[] = [];
    try {
      uris = await pickScreenshots(3);
      if (!uris.length) return;
      setReading(true);
      const { extracted_text, fields } = await listingClient.extractListing(uris);
      onRead(extracted_text, aiIsSample() ? 'sample' : 'ai', {
        ...(fields.price ? { askingPrice: fields.price } : {}),
        ...(fields.mileage ? { mileage: fields.mileage } : {}),
      });
    } catch (e) {
      if (e instanceof PhotoPermissionError)
        showAlert('Permission needed', tr('{message} Turn it on in the iPhone Settings app.', { message: tr(e.message) }));
      else if (e instanceof ApiError && e.code === 'quota_exceeded')
        router.push({ pathname: '/paywall', params: { placement: 'premium_feature' } });
      else showAlert('Couldn’t read the screenshots', errorText(e));
    } finally {
      deleteTempImages(uris);
      setReading(false);
    }
  };
  return (
    <>
      {readFrom ? (
        <AppText variant="caption" tone={readFrom === 'sample' ? 'caution' : 'muted'}>
          {readFrom === 'sample'
            ? 'Sample text: reading screenshots needs our server, which isn’t switched on yet.'
            : 'Read by AI from your screenshots, which were then deleted. Check the text: AI can misread.'}
        </AppText>
      ) : null}
      <TextField
        label="Paste the listing text"
        multiline
        lines={6}
        value={text}
        onChangeText={onText}
        onFocus={onTyping}
        placeholder={tr('Copy the ad’s description from Facebook Marketplace, Craigslist or a dealer site and paste it here.')}
      />
      {why ? (
        <AppText variant="label" tone={why === 'link' ? 'caution' : 'muted'}>
          {why === 'link'
            ? 'This is only a link, and the app can’t open it. Open the ad, copy its text and paste it here.'
            : 'That’s too short to check. Paste the whole ad: its description, the price and the mileage.'}
        </AppText>
      ) : null}
      {children}
      <Button
        label="Or read it from screenshots"
        icon={premium ? 'images-outline' : 'lock-closed-outline'}
        accessibilityHint={premium ? undefined : tr('Premium feature')}
        kind="ghost"
        loading={reading}
        onPress={readScreenshots}
      />
    </>
  );
}
