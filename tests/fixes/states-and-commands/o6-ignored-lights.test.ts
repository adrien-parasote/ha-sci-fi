// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/lights/sci-fi-lights.js';

import {makeMockHass} from '../../fixtures/mock-hass.js';
import {entity, mount} from './fixture.js';

const registryEntry = (id: string) => ({
  entity_id: id,
  area_id: 'a',
  device_id: null,
  disabled_by: null,
});

async function card(states: Record<string, string>) {
  const callService = vi.fn().mockResolvedValue({});
  const el = await mount(
    'sci-fi-lights',
    {
      hass: {
        ...makeMockHass({
          states: Object.fromEntries(
            Object.entries(states).map(([id, s]) => [id, entity(id, s)])
          ),
        } as any),
        callService,
        entities: Object.fromEntries(
          Object.keys(states).map((id) => [id, registryEntry(id)])
        ),
        devices: {},
        areas: {a: {area_id: 'a', name: 'A', floor_id: 'f'}},
        floors: {f: {floor_id: 'f', name: 'F', level: 0}},
      },
    },
    {type: 'custom:sci-fi-lights', ignored_entities: ['light.led']}
  );
  return {el, callService};
}

describe('ignored lights', () => {
  afterEach(() => document.body.replaceChildren());

  it('o6 an ignored light that is on leaves house, floor and room off and switchable on', async () => {
    const {el, callService} = await card({'light.led': 'on', 'light.x': 'off'});
    for (const hexa of el.shadowRoot.querySelectorAll(
      '.floor-hexa, .area-hexa'
    )) {
      expect(hexa.dataset.active).toBe('false');
    }
    expect(
      el.shadowRoot
        .querySelector('.area-content')
        .classList.contains('area-off')
    ).toBe(true);
    const buttons = el.shadowRoot.querySelectorAll('.power-btn');
    expect(buttons).toHaveLength(3);
    for (const button of buttons) button.click();
    expect(callService.mock.calls).toEqual(
      Array.from({length: 3}, () => [
        'light',
        'turn_on',
        {entity_id: ['light.x']},
      ])
    );
  });

  it('o6 a light that is not ignored still turns the buttons to off', async () => {
    const {el, callService} = await card({'light.led': 'off', 'light.x': 'on'});
    for (const button of el.shadowRoot.querySelectorAll('.power-btn'))
      button.click();
    expect(callService.mock.calls.map((c) => c[1])).toEqual([
      'turn_off',
      'turn_off',
      'turn_off',
    ]);
  });
});
