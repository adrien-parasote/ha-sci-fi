// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/water/sci-fi-water-management.js';

import {makeMockEntityEntry, makeMockHass} from '../../fixtures/mock-hass.js';
import {entity, mount} from './fixture.js';

async function card(id: string, state: string) {
  const callService = vi.fn().mockResolvedValue({});
  const el = await mount(
    'sci-fi-water-management',
    {
      hass: {
        ...makeMockHass({
          states: {[id]: entity(id, state)},
          entities: {
            [id]: makeMockEntityEntry({
              entity_id: id,
              area_id: 'a',
              domain: id.split('.')[0]!,
              labels: ['water'],
            } as any),
          },
          areas: {a: {area_id: 'a', name: 'A', floor_id: 'f'}},
          floors: {f: {floor_id: 'f', name: 'F', level: 0}},
        } as any),
        callService,
      },
    },
    {type: 'custom:sci-fi-water-management'}
  );
  return {el, callService};
}

describe('water valves', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['valve.v', 'open', true, 'valve', 'close_valve'],
    ['valve.v', 'opening', true, 'valve', 'close_valve'],
    ['valve.v', 'closed', false, 'valve', 'open_valve'],
    ['valve.v', 'closing', false, 'valve', 'open_valve'],
    ['switch.s', 'on', true, 'switch', 'turn_off'],
    ['switch.s', 'off', false, 'switch', 'turn_on'],
  ])(
    'o7 %s %s reads on=%s and toggles through %s.%s',
    async (id, state, on, domain, service) => {
      const {el, callService} = await card(id, state);
      const toggle = el.shadowRoot.querySelector('sf-toggle-switch');
      expect(toggle.checked).toBe(on);
      expect(el.shadowRoot.querySelector('.floor-hexa').dataset.active).toBe(
        String(on)
      );
      toggle.dispatchEvent(new CustomEvent('sf-toggle-change'));
      expect(callService.mock.calls).toEqual([
        [domain, service, {entity_id: id}],
      ]);
    }
  );
});
