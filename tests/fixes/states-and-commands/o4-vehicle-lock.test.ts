// @vitest-environment happy-dom
import {afterEach, describe, expect, it} from 'vitest';

import '../../../src/cards/vehicles/sf-landspeeder.js';

import {makeMockHass} from '../../fixtures/mock-hass.js';
import {entity, mount} from './fixture.js';

async function lockPanel(
  id: string,
  state?: string
): Promise<'locked' | 'open' | 'hidden'> {
  const el = await mount('sf-landspeeder', {
    vehicle: {id: 'v', name: 'V', lock_status: id},
    hass: makeMockHass({
      states: state === undefined ? {} : {[id]: entity(id, state)},
    } as any),
  });
  const panel = el.shadowRoot.querySelector('.lock');
  if (!panel) return 'hidden';
  return panel.querySelector('.orange') ? 'open' : 'locked';
}

describe('vehicle lock panel', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['binary_sensor.l', 'off', 'locked'],
    ['binary_sensor.l', 'on', 'open'],
    ['lock.l', 'locked', 'locked'],
    ['lock.l', 'unlocked', 'open'],
    ['lock.l', 'jammed', 'open'],
    ['binary_sensor.l', 'unavailable', 'hidden'],
    ['binary_sensor.l', 'unknown', 'hidden'],
    ['binary_sensor.l', undefined, 'hidden'],
  ])('o4 %s in state %s reads %s', async (id, state, expected) => {
    expect(await lockPanel(id, state)).toBe(expected);
  });
});
