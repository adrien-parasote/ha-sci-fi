// @vitest-environment happy-dom
/** What the weather card shows for a figure Home Assistant does not have, and the units it writes. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/weather/sci-fi-weather.js';

import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

vi.mock('chart.js', () => {
  class Part {}
  return {
    Chart: class {
      static register() {}
      data = {labels: [], datasets: [{data: []}]};
      options = {};
      update() {}
      destroy() {}
    },
    LineController: Part,
    BarController: Part,
    LineElement: Part,
    BarElement: Part,
    PointElement: Part,
    LinearScale: Part,
    CategoryScale: Part,
    Filler: Part,
    Tooltip: Part,
  };
});

afterEach(() => document.body.replaceChildren());

interface House {
  weather?: Record<string, unknown>;
  sensors?: Record<string, [state: string, unit?: string]>;
  unitSystem?: Record<string, string>;
  daily?: Record<string, unknown>;
  chart?: string;
}

async function mount({
  weather = {},
  sensors = {},
  unitSystem,
  daily,
  chart,
}: House) {
  const el = document.createElement('sci-fi-weather') as any;
  el.setConfig({
    type: 'custom:sci-fi-weather',
    weather_entity: 'weather.home',
    chart_first_kind_to_render: chart,
  });
  const hass = makeMockHass({
    states: {
      'weather.home': makeMockEntity({
        entity_id: 'weather.home',
        state: 'sunny',
        attributes: weather,
      }),
      ...Object.fromEntries(
        Object.entries(sensors).map(([suffix, [state, unit]]) => {
          const entity_id = `sensor.home_${suffix}`;
          return [
            entity_id,
            makeMockEntity({
              entity_id,
              state,
              attributes: unit ? {unit_of_measurement: unit} : {},
            }),
          ];
        })
      ),
    },
  });
  el.hass = {
    ...hass,
    config: unitSystem ? {unit_system: unitSystem} : undefined,
    connection: {
      ...hass.connection,
      subscribeMessage: async (
        send: (m: unknown) => void,
        message: {forecast_type: string}
      ) => {
        if (daily && message.forecast_type === 'daily') {
          send({
            forecast: [
              {datetime: '2026-12-27T12:00:00', condition: 'sunny', ...daily},
            ],
          });
        }
        return () => {};
      },
    },
  };
  document.body.appendChild(el);
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
  const text = (selector: string) =>
    el.shadowRoot
      .querySelector(selector)
      .textContent.replace(/\s+/g, ' ')
      .trim();
  return {el, text};
}

describe('missing figures', () => {
  it('reads a dash for a sensor that is absent, unavailable or unknown, and a real zero as zero', async () => {
    const {text} = await mount({
      sensors: {
        cloud_cover: ['unavailable', '%'],
        rain_chance: ['unknown', '%'],
        snow_chance: ['0', '%'],
      },
    });
    const summary = text('.today-summary');
    expect(summary.match(/—/g)).toHaveLength(4);
    expect(summary).toContain('0%');
    expect(summary).not.toMatch(/unavailable|unknown/);
  });

  it('reads a dash for a temperature the entity or the forecast does not carry', async () => {
    const {el, text} = await mount({daily: {temperature: 12}});
    expect(text('.weather-clock .state')).toMatch(/, —$/);
    expect(
      [...el.shadowRoot.querySelectorAll('.weather .temp')].map(
        (t: any) => t.textContent
      )
    ).toEqual(['—', '12°C']);
    expect(el.shadowRoot.textContent).not.toContain('undefined');
  });
});

describe('unit of the chart', () => {
  const IMPERIAL = {
    temperature: '°F',
    accumulated_precipitation: 'in',
    wind_speed: 'mph',
  };
  it.each([
    ['temperature', {temperature_unit: 'K'}, 'K', '°F'],
    ['precipitation', {precipitation_unit: 'cm'}, 'cm', 'in'],
    ['wind_speed', {wind_speed_unit: 'kn'}, 'kn', 'mph'],
  ])(
    '%s: the one of the weather entity, then the one of the house, then none',
    async (chart, weather, own, house) => {
      expect(
        (await mount({chart, weather, unitSystem: IMPERIAL})).text(
          '.chart-header .label'
        )
      ).toContain(`(${own})`);
      document.body.replaceChildren();
      expect(
        (await mount({chart, unitSystem: IMPERIAL})).text(
          '.chart-header .label'
        )
      ).toContain(`(${house})`);
      document.body.replaceChildren();
      expect((await mount({chart})).text('.chart-header .label')).not.toMatch(
        /[()]/
      );
    }
  );
});
