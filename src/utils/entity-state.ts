/**
 * entity-state.ts — reading an entity's state without mistaking "no reading"
 * for a value.
 */

/** Home Assistant's two states that carry no reading. */
const NO_READING_STATES: ReadonlySet<string> = new Set([
  'unavailable',
  'unknown',
]);

/** True when the entity says nothing usable: absent, `unavailable` or `unknown`. */
export function isUnusable(state: string | undefined): boolean {
  return state === undefined || NO_READING_STATES.has(state);
}

/** A state or attribute as a finite number, or undefined when it does not hold one. */
export function readNumber(raw: unknown): number | undefined {
  // Number('') is 0: a blank string is no reading
  if (typeof raw === 'string' && raw.trim() === '') return undefined;
  const value = typeof raw === 'string' ? Number(raw) : raw;
  // Number.isFinite never coerces: it is true only for a finite number value
  return Number.isFinite(value) ? (value as number) : undefined;
}

/** The whole part of a numeric state (a count, hours), or undefined. */
export function readWholeNumber(raw: unknown): number | undefined {
  const value = readNumber(raw);
  return value === undefined ? undefined : Math.trunc(value);
}
