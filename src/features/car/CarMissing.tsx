// A page without its car, model or guide (an old link, a deleted car, a failed read): what happened, and a way on.
import { ErrorState } from '@/design/components/States';
import { router } from '@/navigation';

/** The way out of a page that has nothing to show: its header may have no Back when it was opened from a link. */
export const toGarage = { label: 'Go to the garage', icon: 'home-outline', onPress: () => router.dismissTo('/') } as const;

export function CarMissing({ query }: { query?: { isError: boolean; refetch: () => unknown } }) {
  if (query?.isError)
    return (
      <ErrorState
        icon="alert-circle-outline"
        title="Couldn’t open this car"
        message="It is still on this phone. Try again, or close the app and open it again."
        onRetry={() => query.refetch()}
      />
    );
  return <ErrorState title="Car not found" message="It may have been removed." action={toGarage} />;
}
