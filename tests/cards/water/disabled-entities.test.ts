// @vitest-environment happy-dom
/** An entity disabled in the registry is no longer the card's to show. */
import {afterEach, expect, it} from 'vitest';

import '../../../src/cards/water/sci-fi-water-management.js';

import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../../fixtures/mock-hass.js';

afterEach(() => document.body.replaceChildren());

it('lists the enabled entities only', async () => {
  const entry = (entity_id: string, disabled_by: string | null) =>
    makeMockEntityEntry({
      entity_id,
      area_id: 'garden',
      domain: 'switch',
      labels: ['water'],
      disabled_by,
    });
  const el = document.createElement('sci-fi-water-management') as any;
  el.setConfig({type: 'custom:sci-fi-water-management'});
  el.hass = makeMockHass({
    floors: {out: makeMockFloor({floor_id: 'out', name: 'Outside'})},
    areas: {
      garden: makeMockArea({
        area_id: 'garden',
        name: 'Garden',
        floor_id: 'out',
      }),
    },
    entities: {
      'switch.pump': entry('switch.pump', null),
      'switch.old': entry('switch.old', 'user'),
    },
    states: {
      'switch.pump': makeMockEntity({
        entity_id: 'switch.pump',
        state: 'off',
        attributes: {friendly_name: 'Pump'},
      }),
      'switch.old': makeMockEntity({
        entity_id: 'switch.old',
        state: 'on',
        attributes: {friendly_name: 'Old pump'},
      }),
    },
  });
  document.body.appendChild(el);
  await el.updateComplete;
  expect(el.shadowRoot.textContent).toContain('Pump');
  expect(el.shadowRoot.textContent).not.toContain('Old pump');
});
