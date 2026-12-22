import type { Side } from '@/core/side';

import { useFlags } from './useFlags';

/** The half of the garage in front: buying or selling. */
export const useSide = (): Side => useFlags().side;
