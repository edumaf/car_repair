import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Runs when the app goes to the background (phone locked, a call): iOS may close it there, with a half-typed note open. */
export function useOnBackground(run: () => void): void {
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') latest.current();
    });
    return () => sub.remove();
  }, []);
}
