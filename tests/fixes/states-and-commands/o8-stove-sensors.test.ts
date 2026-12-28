// @vitest-environment happy-dom
import {afterEach, describe, expect, it} from 'vitest';

import '../../../src/cards/stove/sci-fi-stove.js';

import {makeMockHass} from '../../fixtures/mock-hass.js';
import {entity, mount} from './fixture.js';

const SENSORS = {
  sensor_inside_temperature: 'sensor.inside',
  sensor_combustion_chamber_temperature: 'sensor.chamber',
  sensor_pressure: 'sensor.pressure',
  sensor_time_to_service: 'sensor.service',
  sensor_actual_power: 'sensor.actual',
  sensor_power: 'sensor.power',
  sensor_fan_speed: 'sensor.fan',
  sensor_pellet_quantity: 'sensor.pellet',
};

/** Service, pressure and fan zones: hidden without a reading. */
const ZONE_ICONS = [
  'mdi:timeline-clock-outline',
  'mdi:gauge',
  'mdi:speedometer',
];

async function content(
  state: string
): Promise<{text: string; root: ShadowRoot}> {
  const ids = [...Object.values(SENSORS), 'counter.bags'];
  const el = await mount(
    'sci-fi-stove',
    {
      hass: makeMockHass({
        states: {
          'climate.stove': entity('climate.stove', 'heat', {
            friendly_name: 'Stove',
          }),
          ...Object.fromEntries(
            ids.map((id) => [id, entity(id, state, {unit_of_measurement: 'u'})])
          ),
        },
      } as any),
    },
    {
      type: 'custom:sci-fi-stove',
      entity: 'climate.stove',
      sensors: SENSORS,
      storage_counter: 'counter.bags',
    }
  );
  const root: ShadowRoot = el.shadowRoot;
  return {
    root,
    text: root.querySelector('.content')!.textContent!.replace(/\s+/g, ' '),
  };
}

describe('stove sensors without a reading', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(['unavailable', 'unknown', 'nan', 'error', ''])(
    'o8 "%s" sensors never read as a value',
    async (state) => {
      const {text, root} = await content(state);
      expect(text).not.toMatch(/nan|unavailable|unknown|error|\bu\b|0°C/i);
      expect(root.querySelector('sf-stack-bar')).toBeNull();
      expect(root.querySelectorAll('.no-temp')).toHaveLength(2);
      expect(
        [...root.querySelectorAll('.power .nothing')].map((e) =>
          e.textContent!.trim()
        )
      ).toEqual(['N/A', 'N/A']);
      for (const icon of ZONE_ICONS)
        expect(root.querySelector(`sf-icon[icon="${icon}"]`), icon).toBeNull();
    }
  );

  it('o8 readable sensors keep their values, zero included', async () => {
    const full = await content('12');
    expect((full.root.querySelector('sf-stack-bar') as any).val).toBe(12);
    expect(full.text).toContain('12°C');
    expect(full.text).toContain(': 12u');
    for (const icon of ZONE_ICONS)
      expect(
        full.root.querySelector(`sf-icon[icon="${icon}"]`),
        icon
      ).not.toBeNull();
    expect((await content('120.5')).text).toContain(': 120u');
    expect(
      ((await content('0')).root.querySelector('sf-stack-bar') as any).val
    ).toBe(0);
  });
});
