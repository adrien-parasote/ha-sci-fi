/**
 * temperature-wheel.ts — the setpoints a radiator's wheel can move to.
 * Spec: docs/specs/cards/climates.md § Temperature wheel.
 */
import {readNumber} from '../../utils/entity-state.js';

const DEFAULT_MIN = 7;
const DEFAULT_MAX = 30;
const DEFAULT_STEP = 1;
/** A setpoint this close to a grid value, in steps, is on it: 0.1 is not exact in binary. */
const EPSILON = 1e-6;

/**
 * The current setpoint between its two neighbours on the thermostat's grid
 * (`min_temp`, then one `target_temp_step` after another up to `max_temp`).
 * A neighbour outside the bounds is left out. Empty without a setpoint.
 */
export function temperatureChoices(
  attributes: Record<string, unknown>
): readonly number[] {
  const target = readNumber(attributes['temperature']);
  if (target === undefined) return [];
  const min = readNumber(attributes['min_temp']) ?? DEFAULT_MIN;
  const max = readNumber(attributes['max_temp']) ?? DEFAULT_MAX;
  const givenStep = readNumber(attributes['target_temp_step']);
  const step =
    givenStep !== undefined && givenStep > 0 ? givenStep : DEFAULT_STEP;

  const position = (target - min) / step;
  const last = Math.floor((max - min) / step + EPSILON);
  const below = Math.min(Math.ceil(position - EPSILON) - 1, last);
  const above = Math.max(Math.floor(position + EPSILON) + 1, 0);
  const valueAt = (index: number): number =>
    Number((min + index * step).toFixed(3));
  return [
    ...(below >= 0 ? [valueAt(below)] : []),
    target,
    ...(above <= last ? [valueAt(above)] : []),
  ];
}
