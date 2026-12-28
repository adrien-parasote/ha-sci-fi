// @vitest-environment happy-dom
/** What the weather card hands to its chart, and what it draws from the forecasts it is sent. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/cards/weather/sci-fi-weather.js';

import {setLocale} from '../../src/locales/localization.js';
import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';

type Drawing = {
  ctx: object;
  data: unknown;
  chartArea: {top: number};
  getDatasetMeta(index: number): unknown;
  draw(): void;
};
type Plugin = {id: string; afterDatasetsDraw(chart: Drawing): void};
type Handed = {
  data: {labels: string[]; datasets: Record<string, unknown>[]};
  options: Record<string, unknown>;
  plugins: Plugin[];
};
type Forecast = Record<string, unknown>;

const {charts, broken} = vi.hoisted(() => ({
  charts: [] as (Handed & {update: () => void})[],
  broken: {by: undefined as Error | undefined},
}));

vi.mock('chart.js', () => {
  class Part {}
  class Chart {
    static register(): void {}
    data: unknown;
    options: unknown;
    update = vi.fn();
    destroy = vi.fn();
    plugins: unknown;
    constructor(
      readonly canvas: unknown,
      config: {data: unknown; options: unknown; plugins: unknown}
    ) {
      if (broken.by !== undefined) throw broken.by;
      this.data = config.data;
      this.options = config.options;
      this.plugins = config.plugins;
      charts.push(this as never);
    }
  }
  return {
    Chart,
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

type Card = HTMLElement & {
  hass: unknown;
  updateComplete: Promise<unknown>;
  setConfig(config: unknown): void;
};

const DAY = 15;
const at = (day: number, hour: number): string =>
  new Date(2026, 5, day, hour).toISOString();
const HOURLY = [0, 5, 6, 7, 12, 20, 21, 23].map((hour) => ({
  datetime: at(DAY, hour),
  condition: hour === 12 ? 'rainy' : 'sunny',
  temperature: hour,
  precipitation: hour / 10,
  wind_speed: hour * 2,
}));
const NEXT = {
  datetime: at(DAY + 1, 9),
  condition: 'cloudy',
  temperature: 99,
  precipitation: 9,
  wind_speed: 88,
};
const DAILY = [
  {datetime: at(DAY, 12), condition: 'sunny', temperature: 20, templow: 9},
  {
    datetime: at(DAY + 1, 12),
    condition: 'rainy',
    temperature: 20.5,
    templow: 21,
  },
  ...[2, 3, 4, 5, 6].map((more) => ({
    datetime: at(DAY + more, 12),
    condition: 'cloudy',
    temperature: 21 + more,
    templow: 1,
  })),
];

let send: Record<string, (message: {forecast?: unknown}) => void>;
let asked: unknown[];

async function settle(el: Card): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
  await el.updateComplete;
}

type States = Record<string, [state: string, attributes?: Forecast]>;

async function open(
  config: Forecast = {},
  sun: string | null = 'above_horizon',
  attributes: Forecast = {},
  others: States = {}
): Promise<Card> {
  const el = document.createElement('sci-fi-weather') as Card;
  el.setConfig({
    type: 'custom:sci-fi-weather',
    weather_entity: 'weather.home',
    ...config,
  });
  const states = {
    'weather.home': makeMockEntity({
      entity_id: 'weather.home',
      state: 'sunny',
      attributes: {temperature: 18, ...attributes},
    }),
    ...(sun === null
      ? {}
      : {'sun.sun': makeMockEntity({entity_id: 'sun.sun', state: sun})}),
    ...Object.fromEntries(
      Object.entries(others).map(([entity_id, [state, more = {}]]) => [
        entity_id,
        makeMockEntity({entity_id, state, attributes: more}),
      ])
    ),
  };
  const hass = makeMockHass({language: 'en', states}) as unknown as {
    connection: Record<string, unknown>;
  };
  hass.connection.subscribeMessage = async (
    callback: (message: {forecast?: unknown}) => void,
    message: {forecast_type: string}
  ) => {
    asked.push(message);
    send[message.forecast_type] = callback;
    return Promise.resolve(() => {});
  };
  el.hass = hass;
  document.body.appendChild(el);
  await settle(el);
  return el;
}

async function forecast(
  el: Card,
  hourly: unknown,
  daily: unknown
): Promise<void> {
  send.hourly!({forecast: hourly});
  send.daily!({forecast: daily});
  await settle(el);
}

const all = (el: Card, selector: string): HTMLElement[] => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];
const text = (el: Element): string =>
  (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const chart = (): Handed => charts[charts.length - 1]!;
/** What the chart holds; the space before AM and PM is not the same in every version of the locale data. */
const handed = (): Handed['data'] => {
  const data = structuredClone(chart().data);
  return {
    ...data,
    labels: data.labels.map((label) => label.replace(/\s/g, ' ')),
  };
};
const days = (el: Card): string[] =>
  all(el, '.days-forecast .weather').map(
    (day) =>
      `${day.className} ${text(day)} ${[...day.querySelectorAll('.temp')].map((t) => t.className).join()}`
  );

beforeEach(async () => {
  vi.useFakeTimers({now: new Date(2026, 5, DAY, 14, 32)});
  charts.length = 0;
  broken.by = undefined;
  send = {};
  asked = [];
  await setLocale('en');
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the forecasts', () => {
  it('are asked for the entity, hour by hour and day by day', async () => {
    await open();
    expect(asked).toEqual(
      ['hourly', 'daily'].map((forecast_type) => ({
        type: 'weather/subscribe_forecast',
        forecast_type,
        entity_id: 'weather.home',
      }))
    );
  });

  it('give the hours of the day shown, with their night and day icons', async () => {
    const el = await open();
    await forecast(el, [...HOURLY, NEXT], DAILY);
    expect(handed()).toMatchSnapshot();
    expect(chart().options).toMatchSnapshot();
  });

  it('take every icon for a day one without the sun', async () => {
    const el = await open({}, null);
    await forecast(el, HOURLY, DAILY);
    expect(handed().datasets[0]!.weather).toMatchSnapshot();
  });

  it('give nothing without a day, or with a day without a date', async () => {
    const el = await open();
    await forecast(el, HOURLY, []);
    expect([handed().labels, days(el)]).toEqual([[], []]);
    await forecast(el, HOURLY, 'not a list');
    expect(handed().labels).toEqual([]);
  });

  it('give nothing when the day chosen is no longer among them', async () => {
    const el = await open();
    await forecast(el, HOURLY, DAILY);
    all(el, '.days-forecast .weather')[3]!.click();
    await settle(el);
    await forecast(el, HOURLY, DAILY.slice(0, 2));
    expect([handed().labels, days(el).length]).toEqual([[], 2]);
  });

  it('show five days unless told otherwise, warm above twenty degrees', async () => {
    const el = await open();
    await forecast(el, HOURLY, DAILY);
    expect(days(el)).toMatchSnapshot();
    const two = await open({weather_daily_forecast_limit: 2}, 'above_horizon', {
      temperature_unit: '°F',
    });
    await forecast(two, HOURLY, DAILY);
    expect(days(two)).toMatchSnapshot();
  });

  it('follow the day and the figure chosen', async () => {
    const el = await open();
    await forecast(el, [...HOURLY, NEXT], DAILY);
    all(el, '.days-forecast .weather')[1]!.click();
    await settle(el);
    expect(handed()).toMatchSnapshot();
    all(el, '.days-forecast .weather')[0]!.click();
    await settle(el);
    const drawn = [];
    for (const i of all(el, '.dropdown-item').keys()) {
      all(el, '.dropdown-item')[i]!.click();
      await settle(el);
      drawn.push({
        title: text(all(el, '.chart-header .title .label')[0]!),
        data: handed(),
        scales: chart().options.scales,
      });
    }
    expect(drawn).toMatchSnapshot();
  });
});

describe('the rest of the card', () => {
  /** The card with its smallest config, on a given Home Assistant. */
  const show = async (hass: unknown): Promise<Card> => {
    const el = document.createElement('sci-fi-weather') as Card;
    el.setConfig({
      type: 'custom:sci-fi-weather',
      weather_entity: 'weather.home',
    });
    el.hass = hass;
    document.body.appendChild(el);
    await settle(el);
    return el;
  };

  it('shows the time, the date, the sky and the temperature', async () => {
    const header = async (...args: Parameters<typeof open>): Promise<string> =>
      text(all(await open(...args), '.header')[0]!).replace(/\s/g, ' ');
    expect(await header()).toBe('Sunny, 18°C 2:32 PM Mon, 06/15/2026');
    expect(await header({}, 'below_horizon', {temperature_unit: '°F'})).toBe(
      'Sunny, 18°F 2:32 PM Mon, 06/15/2026'
    );
    const icon = async (sun: string | null): Promise<string> =>
      all(await open({}, sun), '.weather-icon sf-icon')[0]!.getAttribute(
        'icon'
      )!;
    expect([
      await icon('above_horizon'),
      await icon('below_horizon'),
      await icon(null),
    ]).toEqual(['sf:sunny-day', 'sf:sunny-night', 'sf:sunny-day']);
  });

  it('shows the figures of the day with their units, a dash for those it does not have', async () => {
    const el = await open(
      {},
      null,
      {},
      {
        'sensor.home_cloud_cover': ['73', {unit_of_measurement: '%'}],
        'sensor.home_daily_precipitation': ['1.5'],
        'sensor.home_rain_chance': ['unavailable', {unit_of_measurement: '%'}],
        'sensor.home_freeze_chance': ['unknown', {unit_of_measurement: '%'}],
      }
    );
    expect(all(el, '.sensor').map(text)).toMatchSnapshot();
  });

  it('shows each alert at its level, and none on a green day', async () => {
    const alert = {
      entity_id: 'sensor.alert',
      state_green: 'G',
      state_yellow: 'Y',
      state_orange: 'O',
      state_red: 'R',
    };
    const shown = async (state: string): Promise<string[]> => {
      const el = await open(
        {alert},
        null,
        {},
        {
          'sensor.alert': [
            state,
            {
              wind: 'Y',
              flood: 'O',
              storm: 'R',
              snow: 'G',
              friendly_name: 'Alert',
            },
          ],
        }
      );
      return all(el, '.alerts .alert').map(
        (node) => `${node.className} ${text(node)}`
      );
    };
    expect(await shown('Y')).toEqual([
      'alert yellow wind',
      'alert orange flood',
      'alert red storm',
    ]);
    expect(await shown('G')).toEqual([]);
  });

  it('names its unit after the entity, else after Home Assistant', async () => {
    const title = (el: Card): string =>
      text(all(el, '.chart-header .title .label')[0]!);
    expect(title(await open({}, null, {temperature_unit: '°F'}))).toBe(
      'Forecasted temperatures (°F)'
    );
    const {hass} = await open();
    expect(
      title(
        await show({
          ...(hass as object),
          config: {unit_system: {temperature: 'K'}},
        })
      )
    ).toBe('Forecasted temperatures (K)');
  });

  it('speaks the language of Home Assistant, else that of the browser', async () => {
    const el = await open();
    await forecast(el, HOURLY, DAILY.slice(0, 1));
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr');
    const other = await show({...(el.hass as object), locale: undefined});
    await forecast(other, HOURLY, DAILY.slice(0, 1));
    const clock = (card: Card): string =>
      text(all(card, '.weather-clock')[0]!).replace(/\s/g, ' ');
    expect([
      clock(el),
      clock(other),
      days(el),
      days(other),
      handed().labels,
    ]).toMatchSnapshot();
  });

  it('says that the entity is not found, and why a day without a date cannot be drawn', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const el = await open();
    await forecast(el, HOURLY, [{condition: 'sunny', temperature: 1}]);
    expect(text(el.shadowRoot!.querySelector('ha-card')!)).toMatch(
      /Invalid time value|date value is not finite/i
    );
    expect(
      text(
        (
          await open({weather_entity: 'weather.none'})
        ).shadowRoot!.querySelector('ha-card')!
      )
    ).toContain('weather.none');
  });

  it('says why its chart cannot be made', async () => {
    const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
    broken.by = new Error('no canvas');
    const el = await open();
    await forecast(el, HOURLY, DAILY);
    expect(said).toHaveBeenCalledWith('Chart.js failed to init', broken.by);
  });
});

describe('the icons over the chart', () => {
  const images: {onload(): void; onerror(): void; src: string}[] = [];
  const plugin = async (): Promise<Plugin> => {
    await forecast(await open(), HOURLY, DAILY);
    return chart().plugins[0]!;
  };
  /** A chart of these icons, forty pixels apart, and where each is drawn. */
  const drawingOf = (
    weather: string[] | undefined
  ): Drawing & {
    at: unknown[][];
    draw: ReturnType<typeof vi.fn<() => void>>;
  } => {
    const drawn: unknown[][] = [];
    return {
      at: drawn,
      ctx: {
        save: vi.fn(),
        restore: vi.fn(),
        drawImage: (image: {src: string}, ...where: number[]) =>
          drawn.push([images.indexOf(image as never), ...where]),
      },
      data: {datasets: [{weather}]},
      chartArea: {top: 30},
      getDatasetMeta: (index) =>
        index === 0
          ? {data: (weather ?? []).map((_, i) => ({x: 40 * i}))}
          : undefined,
      draw: vi.fn<() => void>(),
    };
  };
  const arrive = async (how: 'onload' | 'onerror'): Promise<void> => {
    for (const image of images) image[how]();
    await vi.advanceTimersByTimeAsync(0);
  };

  beforeEach(() => {
    images.length = 0;
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        constructor() {
          images.push(this as never);
        }
      }
    );
  });

  it('are drawn once decoded, above each hour, one out of two from ten hours on', async () => {
    const icons = await plugin();
    const nine = drawingOf(Array.from({length: 9}, () => 'sunny-day'));
    icons.afterDatasetsDraw(nine);
    expect([icons.id, images.length, nine.at]).toEqual(['weatherIcon', 1, []]);
    await arrive('onload');
    expect(nine.draw).toHaveBeenCalledTimes(1);
    icons.afterDatasetsDraw(nine);
    expect(nine.at).toEqual(
      Array.from({length: 9}, (_, i) => [0, 40 * i - 10, 5, 20, 20])
    );
    expect(nine.draw).toHaveBeenCalledTimes(1);
    const ten = drawingOf(Array.from({length: 10}, () => 'sunny-day'));
    icons.afterDatasetsDraw(ten);
    expect(ten.at.map(([, x]) => x)).toEqual([-10, 70, 150, 230, 310]);
  });

  it('are left out when they cannot be decoded, and when the chart has none', async () => {
    const icons = await plugin();
    const lost = drawingOf(['fog-day']);
    icons.afterDatasetsDraw(lost);
    await arrive('onerror');
    icons.afterDatasetsDraw(lost);
    await arrive('onerror');
    expect([images.length, lost.at, lost.draw.mock.calls.length]).toEqual([
      1,
      [],
      1,
    ]);
    const none = drawingOf(undefined);
    icons.afterDatasetsDraw(none);
    expect([none.at, none.draw.mock.calls.length]).toEqual([[], 0]);
  });
});
