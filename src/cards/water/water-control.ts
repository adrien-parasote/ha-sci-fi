/**
 * water-control.ts — what "on" means, and which service toggles it, per domain
 * of the water card. Spec: docs/specs/cards/water.md § Features 3.
 */
import {DOMAIN} from '../../types/domains.js';

const ACTIVE_STATES: readonly string[] = ['on'];
/** A valve is never `on`: water runs while it is open or opening. */
const ACTIVE_VALVE_STATES: readonly string[] = ['open', 'opening'];

export function isEntityActive(
  entityId: string,
  state: string | undefined
): boolean {
  if (state === undefined) return false;
  const isValve = entityId.startsWith(`${DOMAIN.VALVE}.`);
  return (isValve ? ACTIVE_VALVE_STATES : ACTIVE_STATES).includes(state);
}

/** The valve domain has no turn_on / turn_off service. */
export function toggleService(domain: string, isOn: boolean): string {
  if (domain === DOMAIN.VALVE) return isOn ? 'close_valve' : 'open_valve';
  return isOn ? 'turn_off' : 'turn_on';
}
