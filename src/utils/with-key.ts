/**
 * A copy of `source` where `key` holds `value`. An emptied field takes its key away:
 * a key left behind with an empty text hides the default the card would show.
 */
export function withKey<T extends object>(
  source: T | null | undefined,
  key: string,
  value: unknown
): T {
  const next: Record<string, unknown> = {...source};
  if (value === '' || value === undefined || value === null) delete next[key];
  else next[key] = value;
  return next as T;
}
