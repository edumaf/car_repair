/** Stored JSON that a crash or a full phone cut short: one damaged row must never hide every car. */
export function safeJson<T>(text: string | null | undefined, fallback: T): T {
  if (!text) return fallback;
  try {
    return (JSON.parse(text) as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

/** The same for a list: anything that isn't one is an empty list. */
export const safeList = (text: string | null | undefined): string[] => {
  const list = safeJson<unknown>(text, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
};
