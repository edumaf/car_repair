// "Look up a model": the picker that opens a model's page without adding a car. In the US the official list by year,
// because NHTSA's recalls and ratings need its exact model names; elsewhere our own list.
import { getRegion } from '@/core/region';
import { router } from '@/navigation';

export const openLookUp = () => router.push({ pathname: getRegion() === 'us' ? '/add/ymm' : '/add/model', params: { for: 'look' } });
