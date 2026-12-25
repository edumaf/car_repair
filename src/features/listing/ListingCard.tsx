/** Ad check on a car's page (CLAUDE.md §6.6): instant, on-device matching against our red-flag list. */
import { useState } from 'react';

import { announce } from '@/design/announce';
import { tr } from '@/core/i18n/i18n';
import { listingFlagsForCar } from '@/core/listing/fieldFlags';
import { listingOverall } from '@/core/listing/matchListingFlags';
import { cantCheck, isOnlyLink } from '@/core/listing/onlyLink';
import type { PriceCheckResult } from '@/core/price/priceCheck';
import type { CarRecord } from '@/db/carsRepository';
import { AppText } from '@/design/components/AppText';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';

import { factsOf, ListingBox, trackListing, type ListingFill, type ReadFrom } from './ListingBox';
import { fillText, listingResult, ListingSigns } from './ListingSigns';

export function ListingCard({
  car,
  priceResult,
  onSave,
  onFill,
  onTyping,
}: {
  car: CarRecord;
  priceResult: PriceCheckResult | null;
  onSave: (text: string | null) => void;
  /** Asking price / mileage found in the ad, for the fields the user hasn't filled in. */
  onFill: (fields: ListingFill) => void;
  /** The listing box got the keyboard: bring the card into view. */
  onTyping: () => void;
}) {
  // A saved link was never an ad we could check: open the box again instead of a verdict on it.
  const [editing, setEditing] = useState(!car.listingText || isOnlyLink(car.listingText));
  const [text, setText] = useState(car.listingText ?? '');
  const [readFrom, setReadFrom] = useState<ReadFrom>(null);
  const [filled, setFilled] = useState<ListingFill | null>(null);

  /** Only what the user hasn't filled in; null when there's nothing new. */
  const fill = (f: ListingFill): ListingFill | null => {
    const empty: ListingFill = {};
    if (car.askingPrice == null && f.askingPrice) empty.askingPrice = f.askingPrice;
    if (car.mileage == null && f.mileage)
      Object.assign(empty, { mileage: f.mileage, ...(f.mileageUnit ? { mileageUnit: f.mileageUnit } : {}) });
    if (!Object.keys(empty).length) return null;
    onFill(empty);
    return empty;
  };
  const check = () => {
    const saved = text.trim() || null;
    onSave(saved);
    if (!saved) {
      setReadFrom(null);
      return;
    }
    const matches = listingFlagsForCar({ ...car, listingText: saved }, priceResult);
    trackListing(listingOverall(matches), readFrom);
    announce(listingResult(matches, saved));
    setEditing(false);
    setFilled(fill(factsOf(saved)));
  };

  if (!editing)
    return (
      <Card>
        <ListingSigns
          matches={listingFlagsForCar(car, priceResult)}
          text={car.listingText ?? ''}
          note={filled ? tr('Filled in from the ad: {facts}', { facts: fillText(filled) }) : null}
        />
        <Button
          label="Edit the ad’s text"
          kind="ghost"
          onPress={() => {
            setFilled(null);
            setEditing(true);
          }}
        />
      </Card>
    );
  const removing = !text.trim() && !!car.listingText;
  return (
    <Card>
      <ListingBox
        text={text}
        onText={setText}
        readFrom={readFrom}
        onRead={(read, from, fields) => {
          setText(read);
          setReadFrom(from);
          fill(fields);
        }}
        onTyping={onTyping}>
        <Button
          label={removing ? 'Remove the ad’s text' : 'Check the ad'}
          icon={removing ? 'trash-outline' : 'search'}
          kind="secondary"
          disabled={!!cantCheck(text) || (!text.trim() && !removing)}
          onPress={check}
        />
      </ListingBox>
      {car.listingText ? (
        <Button
          label="Cancel"
          kind="ghost"
          onPress={() => {
            setText(car.listingText ?? '');
            setReadFrom(null);
            setEditing(false);
          }}
        />
      ) : null}
      <AppText variant="caption" tone="muted">
        Pasted text is checked on your phone. Nothing is uploaded.
      </AppText>
    </Card>
  );
}
