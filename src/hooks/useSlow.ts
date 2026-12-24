import { useEffect, useState } from 'react';

/** True once `waiting` has gone on for a while: a person next to a car with one bar of signal needs another way. */
export function useSlow(waiting: boolean, ms = 8000): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), ms);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting, ms]);
  return waiting && slow;
}
