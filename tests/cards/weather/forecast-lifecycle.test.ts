// @vitest-environment happy-dom
/** The two forecast subscriptions of the weather card: opened, retried, and always released. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/weather/sci-fi-weather.js';

import type {HomeAssistantExt} from '../../../src/types/ha.js';
import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

vi.mock('chart.js', () => {
  class Part {}
  return {
    Chart: class {
      static register() {}
      data = {};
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

interface Subscription {
  readonly type: string;
  readonly entity: string;
  readonly release: ReturnType<typeof vi.fn>;
  readonly send: (message: unknown) => void;
  readonly accept: () => void;
  readonly refuse: (err: unknown) => void;
}

let opened: Subscription[];
let el: any;
/** What the card itself logged. */
let warnings: unknown[][];

const FORECAST = [
  {
    datetime: '2026-12-27T12:00:00',
    condition: 'sunny',
    temperature: 12,
    templow: 3,
  },
];

function makeHass(): HomeAssistantExt {
  const entity = (id: string) =>
    makeMockEntity({
      entity_id: id,
      state: 'sunny',
      attributes: {temperature: 10, forecast: ['from the attribute']},
    });
  const hass = makeMockHass({
    states: {
      'weather.home': entity('weather.home'),
      'weather.work': entity('weather.work'),
    },
  });
  const subscribeMessage = (
    send: Subscription['send'],
    message: {forecast_type: string; entity_id: string}
  ) =>
    new Promise((resolve, reject) => {
      const release = vi.fn();
      opened.push({
        type: message.forecast_type,
        entity: message.entity_id,
        release,
        send,
        accept: () => resolve(release),
        refuse: reject,
      });
    });
  return {
    ...hass,
    connection: {...hass.connection, subscribeMessage},
  } as unknown as HomeAssistantExt;
}

const config = (entity: string) => ({
  type: 'custom:sci-fi-weather',
  weather_entity: entity,
});
const settle = async () => {
  await vi.advanceTimersByTimeAsync(0);
  await el.updateComplete;
};
const accept = async (subscriptions: Subscription[]) => {
  subscriptions.forEach((s) => s.accept());
  await settle();
};

describe('forecast subscriptions', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    warnings = [];
    vi.spyOn(console, 'warn').mockImplementation((...args) => {
      if (String(args[0]).startsWith('[sci-fi-weather]')) warnings.push(args);
    });
    opened = [];
    el = document.createElement('sci-fi-weather');
    el.setConfig(config('weather.home'));
    el.hass = makeHass();
    document.body.appendChild(el);
    await settle();
  });

  afterEach(() => {
    el.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('opens one hourly and one daily subscription, and shows what they send', async () => {
    expect(opened.map((s) => s.type).sort()).toEqual(['daily', 'hourly']);
    await accept(opened);
    opened.forEach((s) => s.send({forecast: FORECAST}));
    expect(el._hourlyForecast).toEqual(FORECAST);
    expect(el._dailyForecast).toEqual(FORECAST);
    opened[0]!.send({});
    expect(el._hourlyForecast).toEqual([]);
  });

  it('releases both when the card is removed after they opened', async () => {
    await accept(opened);
    el.remove();
    expect(opened.map((s) => s.release.mock.calls.length)).toEqual([1, 1]);
  });

  it('releases both when the card is removed while they open', async () => {
    el.remove();
    await accept(opened);
    expect(opened.map((s) => s.release.mock.calls.length)).toEqual([1, 1]);
  });

  it('opens nothing for a card that is no longer on the page', async () => {
    el.remove();
    el.hass = makeHass();
    await settle();
    expect(opened).toHaveLength(2);
  });

  it('subscribes again when the card comes back', async () => {
    await accept(opened);
    el.remove();
    document.body.appendChild(el);
    await settle();
    expect(opened).toHaveLength(4);
  });

  it('ignores the former entity once another is configured', async () => {
    const former = [...opened];
    await accept(former);
    former.forEach((s) => s.send({forecast: FORECAST}));
    el.setConfig(config('weather.work'));
    await settle();
    expect(opened.slice(2).map((s) => s.entity)).toEqual([
      'weather.work',
      'weather.work',
    ]);
    expect(former.map((s) => s.release.mock.calls.length)).toEqual([1, 1]);
    former.forEach((s) => s.send({forecast: FORECAST}));
    expect([el._hourlyForecast, el._dailyForecast]).toEqual([[], []]);
  });

  it('keeps its forecasts off the page, unless another entity is configured there', async () => {
    await accept(opened);
    opened.forEach((s) => s.send({forecast: FORECAST}));
    el.remove();
    document.body.appendChild(el);
    await settle();
    expect([el._hourlyForecast, el._dailyForecast]).toEqual([
      FORECAST,
      FORECAST,
    ]);
    el.remove();
    el.setConfig(config('weather.work'));
    document.body.appendChild(el);
    await settle();
    expect([el._hourlyForecast, el._dailyForecast]).toEqual([[], []]);
  });

  it('logs a failure, shows the attribute, and tries once more', async () => {
    const [hourly, daily] = opened as [Subscription, Subscription];
    daily.accept();
    hourly.refuse(new Error('not ready'));
    await settle();
    expect(warnings).toEqual([
      [expect.stringContaining('hourly'), expect.any(Error)],
    ]);
    expect(el._hourlyForecast).toEqual(['from the attribute']);
    await vi.advanceTimersByTimeAsync(5000);
    expect(opened.slice(2).map((s) => s.type)).toEqual(['hourly']);
    await accept(opened.slice(2));
    opened[2]!.send({forecast: FORECAST});
    expect(el._hourlyForecast).toEqual(FORECAST);
  });

  it('gives up after the second failure', async () => {
    opened.forEach((s) => s.refuse(new Error('no')));
    await vi.advanceTimersByTimeAsync(5000);
    opened.slice(2).forEach((s) => s.refuse(new Error('no')));
    await vi.advanceTimersByTimeAsync(60000);
    expect(opened).toHaveLength(4);
    expect(warnings).toHaveLength(4);
  });

  it('drops the pending retry, and the log, of a removed card', async () => {
    opened[0]!.refuse(new Error('no'));
    await settle();
    el.remove();
    opened[1]!.refuse(new Error('no'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(opened).toHaveLength(2);
    expect(warnings).toHaveLength(1);
  });
});
