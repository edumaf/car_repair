import type { Role } from '@/core/role';

import { useFlags } from './useFlags';

/** Buyer, seller or dealer (Settings and the first welcome question). */
export const useRole = (): Role => useFlags().role;
