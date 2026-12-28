/**
 * entity-states — the states Home Assistant gives the domains whose vocabulary is closed.
 * A mock outside of it proves nothing: the card is then tested on a state it never receives.
 */
import type {HassEntity} from '../../src/types/ha.js';

const ON_OFF = ['on', 'off'];
const MOVING = ['open', 'closed', 'opening', 'closing'];

const STATES_BY_DOMAIN: Readonly<Record<string, readonly string[]>> = {
  automation: ON_OFF,
  binary_sensor: ON_OFF,
  climate: ['off', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only'],
  cover: MOVING,
  input_boolean: ON_OFF,
  light: ON_OFF,
  lock: [
    'locked',
    'unlocked',
    'locking',
    'unlocking',
    'jammed',
    'open',
    'opening',
  ],
  switch: ON_OFF,
  vacuum: ['cleaning', 'docked', 'idle', 'paused', 'returning', 'error'],
  valve: MOVING,
};

/** The entities whose state Home Assistant never gives, as `entity_id: state`. */
export function impossibleStates(
  states: Readonly<Record<string, Pick<HassEntity, 'state'> | undefined>>
): string[] {
  return Object.entries(states).flatMap(([id, entity]) => {
    const known = STATES_BY_DOMAIN[id.split('.')[0]!];
    if (!known || entity?.state === undefined) return [];
    return [...known, 'unavailable', 'unknown'].includes(entity.state)
      ? []
      : [`${id}: ${entity.state}`];
  });
}
