// @vitest-environment happy-dom
/** The power history of a plug: when the plugs card asks for it, how long it waits, what it shows meanwhile and after. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Api,
  type Changes,
  FAN,
  LAMP,
  type Raw,
  TV,
  alive,
  bars,
  chartZone,
  choose,
  configure,
  give,
  home,
  later,
  never,
  now,
  one,
  open,
  points,
  press,
  reconfigure,
  setUpCanvas,
  toasts,
} from './plugs-page.js';
import {type Card, all, setUpPage} from './workbench-page.js';

vi.mock('chart.js/auto', async () => ({
  default: (await import('./plugs-page.js')).DrawnChart,
}));

const DAY_MS = 24 * 60 * 60 * 1000;
const LOADING = ['Loading history…'];
const FAILED = ['Power history unavailable'];
const NO_DATA = ['No power data to display'];
const DRAWN = ['chart block'];

let api: ReturnType<typeof vi.fn<Api>>;

const house = (changes: Changes = {}) => home(changes, {api});
const card = (...devices: Raw[]) =>
  open(devices.length > 0 ? devices : [TV], house());
const answer = (...values: string[]) => [points(values)];
/** The sensor each request is about, the oldest first. */
const asked = (): string[] =>
  api.mock.calls.map(([, path]) =>
    new URLSearchParams(path.split('?')[1]).get('filter_entity_id')!
  );
const wait = async (ms: number): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
  await now();
};
const retry = (el: Card) => one(el, '.history-retry');

beforeEach(async () => {
  await setUpPage();
  setUpCanvas();
  api = vi.fn<Api>(never);
});
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the request for the power history', () => {
  it('covers the last 24 hours of the power sensor', async () => {
    const start = new Date(Date.now() - DAY_MS).toISOString();
    await card();
    expect(api.mock.calls).toEqual([
      [
        'GET',
        `history/period/${start}?minimal_response=true&no_attributes=true` +
          '&significant_changes_only=false&filter_entity_id=sensor.tv_power',
      ],
    ]);
  });

  it('escapes the id it is about', async () => {
    await card({...FAN, sensors: {'sensor.a&b=1': {power: true}}});
    expect(api.mock.calls[0]![1]).toMatch(
      /&filter_entity_id=sensor\.a%26b%3D1$/
    );
  });

  it('is about the first power sensor of the plug', async () => {
    const sensors = {
      'sensor.tv_energy': {},
      'sensor.lamp_power': {power: true},
      'sensor.tv_power': {power: true},
    };
    await card({...FAN, sensors});
    expect(asked()).toEqual(['sensor.lamp_power']);
  });

  it.each([
    ['no sensor', undefined],
    ['no power sensor', {'sensor.tv_energy': {}}],
    ['a power said otherwise than by true', {'sensor.tv_energy': {power: 1}}],
  ])('is not made for a plug with %s', async (_what, sensors) => {
    const el = await card({...FAN, sensors});
    await wait(5000);
    expect(api).not.toHaveBeenCalled();
    expect(chartZone(el)).toEqual([]);
  });

  it('waits for the configuration and for Home Assistant, in any order', async () => {
    const el = document.createElement('sci-fi-plugs') as Card;
    document.body.appendChild(el);
    configure(el, TV);
    await now();
    expect(api).not.toHaveBeenCalled();
    await give(el, house());
    expect(asked()).toEqual(['sensor.tv_power']);

    const other = document.createElement('sci-fi-plugs') as Card;
    other.hass = house();
    document.body.appendChild(other);
    await now();
    await reconfigure(other);
    expect(api).toHaveBeenCalledTimes(1);
    await reconfigure(other, LAMP);
    expect(asked()).toEqual(['sensor.tv_power', 'sensor.lamp_power']);
  });

  it('is made once, whatever the readings that follow', async () => {
    const reading = async (el: Card, state: string) =>
      give(el, house({'sensor.tv_power': {state}}));
    const el = await card();
    await reading(el, '46');
    expect(chartZone(el)).toEqual(LOADING);
    await wait(2000);
    await reading(el, '47');
    expect(chartZone(el)).toEqual(FAILED);
    expect(api).toHaveBeenCalledTimes(1);

    api.mockResolvedValue(answer('1'));
    const drawn = await card();
    await reading(drawn, '48');
    expect(chartZone(drawn)).toEqual(DRAWN);
    expect(api).toHaveBeenCalledTimes(2);
  });
});

describe('the answer to the request', () => {
  it.each([
    ['points', answer('1', '2'), DRAWN],
    ['no sensor', [], NO_DATA],
    ['a sensor without a point', [[]], NO_DATA],
    ['points nobody can read', [[42, null, {state: 'on'}]], NO_DATA],
    ['an object', {}, FAILED],
    ['nothing', null, FAILED],
    ['a list of something else', [42], FAILED],
  ])('is %s', async (_what, given, zone) => {
    api.mockResolvedValue(given);
    const el = await card();
    expect(chartZone(el)).toEqual(zone);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ['refuses', () => Promise.reject(new Error('500'))],
    [
      'refuses without an error',
      () => {
        const {promise, reject} = later();
        reject('500');
        return promise;
      },
    ],
    [
      'fails at once',
      () => {
        throw new Error('no connection');
      },
    ],
  ])(
    'is an error when Home Assistant %s, and no message',
    async (_how, fail) => {
      api.mockImplementation(fail);
      const el = await card();
      expect(chartZone(el)).toEqual(FAILED);
      expect(toasts(el)).toEqual([]);
      expect(bars()).toEqual([]);
      expect(vi.getTimerCount()).toBe(0);
    }
  );

  it('is waited for less than 2 seconds', async () => {
    const [inTime, tooLate] = [later(), later()];
    api
      .mockReturnValueOnce(inTime.promise)
      .mockReturnValueOnce(tooLate.promise);
    const el = await card();
    await wait(1999);
    expect(chartZone(el)).toEqual(LOADING);
    inTime.resolve(answer('1'));
    await now();
    expect(chartZone(el)).toEqual(DRAWN);

    const late = await card();
    await wait(2000);
    expect(chartZone(late)).toEqual(FAILED);
    tooLate.resolve(answer('2'));
    await now();
    expect(chartZone(late)).toEqual(FAILED);
    expect(bars()).toEqual([[1]]);
  });

  it('is announced: its wait as a status, its failure as an alert', async () => {
    const el = await card();
    expect(one(el, '.history-loading').getAttribute('role')).toBe('status');
    await wait(2000);
    expect(one(el, '.history-error').getAttribute('role')).toBe('alert');
    expect(retry(el).getAttribute('label')).toBe('Retry');
    expect(retry(el).getAttribute('icon')).toBe('mdi:refresh');
  });

  it('is told in French to a person who reads French', async () => {
    await setLocale('fr');
    const french = (given: Api) =>
      open([TV], home({}, {api: given, language: 'fr'}));
    const failed = await french(() => Promise.reject(new Error('500')));
    expect([
      chartZone(await french(never)),
      chartZone(await french(() => Promise.resolve([]))),
      chartZone(failed),
      retry(failed).getAttribute('label'),
    ]).toMatchSnapshot();
  });
});

describe('Retry', () => {
  beforeEach(() => {
    api.mockRejectedValueOnce(new Error('500'));
  });

  it('asks again, and shows what comes', async () => {
    const second = later();
    const el = await card();
    api.mockReturnValueOnce(second.promise);
    await press(retry(el));
    expect(chartZone(el)).toEqual(LOADING);
    second.resolve(answer('3'));
    await now();
    expect(chartZone(el)).toEqual(DRAWN);
    expect(asked()).toEqual(['sensor.tv_power', 'sensor.tv_power']);
  });

  it('has 2 seconds of its own', async () => {
    const el = await card();
    await wait(1500);
    await press(retry(el));
    await wait(1999);
    expect(chartZone(el)).toEqual(LOADING);
    await wait(1);
    expect(chartZone(el)).toEqual(FAILED);
  });

  it('pressed twice at once asks once', async () => {
    const el = await card();
    const button = one(retry(el), '.btn');
    button.click();
    button.click();
    await now();
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('leaves the focus on the zone of the chart', async () => {
    const el = await card();
    const zone = one(el, '.chart-section');
    await press(retry(el));
    expect(el.shadowRoot!.activeElement).toBe(zone);
    expect(one(el, '.chart-section')).toBe(zone);
  });

  it('is about the plug on the screen', async () => {
    api.mockRejectedValue(new Error('500'));
    const el = await card(TV, LAMP);
    await choose(el, 1);
    await press(retry(el));
    expect(asked()).toEqual([
      'sensor.tv_power',
      'sensor.lamp_power',
      'sensor.lamp_power',
    ]);
  });
});

describe('the histories of several plugs', () => {
  it('are asked for one at a time, as the plugs are shown, and kept', async () => {
    api.mockImplementation((_method, path) =>
      path.includes('tv')
        ? Promise.reject(new Error('500'))
        : Promise.resolve([])
    );
    const el = await card(TV, LAMP, FAN);
    await choose(el, 1);
    expect(chartZone(el)).toEqual(NO_DATA);
    await choose(el, 2);
    expect(chartZone(el)).toEqual([]);
    await choose(el, 0);
    expect(chartZone(el)).toEqual(FAILED);
    await choose(el, 1);
    expect(chartZone(el)).toEqual(NO_DATA);
    expect(asked()).toEqual(['sensor.tv_power', 'sensor.lamp_power']);
  });

  it('arrive in any order, each for its plug', async () => {
    const tv = later();
    api.mockImplementation((_method, path) =>
      path.includes('tv') ? tv.promise : Promise.resolve(answer('7'))
    );
    const el = await card(TV, LAMP);
    await choose(el, 1);
    tv.resolve(answer('9'));
    await now();
    expect(bars()).toEqual([[7]]);
    await choose(el, 0);
    expect(alive()).toEqual([[9]]);
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('survive a new configuration that keeps the plug, and go with a plug it drops', async () => {
    api.mockImplementation(() => Promise.resolve(answer('1')));
    const el = await card(TV, LAMP);
    await choose(el, 1);
    await reconfigure(el, {...LAMP, name: 'Lamp'}, TV);
    expect(chartZone(el)).toEqual(DRAWN);
    expect(api).toHaveBeenCalledTimes(2);
    await reconfigure(el, LAMP);
    await reconfigure(el, TV);
    expect(asked()).toEqual([
      'sensor.tv_power',
      'sensor.lamp_power',
      'sensor.tv_power',
    ]);
  });

  it('forget the answer to a plug dropped, then configured again', async () => {
    const [first, second] = [later(), later()];
    api.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const el = await card(TV);
    await reconfigure(el, FAN);
    await reconfigure(el, TV);
    expect(api).toHaveBeenCalledTimes(2);
    first.resolve(answer('1'));
    await now();
    expect(chartZone(el)).toEqual(LOADING);
    second.resolve(answer('2'));
    await now();
    expect(bars()).toEqual([[2]]);
  });

  it('show nothing of a plug dropped while it was waited for', async () => {
    const el = await card(TV);
    await reconfigure(el, FAN);
    await wait(2000);
    expect(chartZone(el)).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a card taken off the page', () => {
  it('waits no more, and asks again when it is back', async () => {
    const [first, second] = [later(), later()];
    api.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const el = await card();
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
    document.body.appendChild(el);
    await now();
    expect(api).toHaveBeenCalledTimes(2);
    first.resolve(answer('1'));
    await now();
    expect(chartZone(el)).toEqual(LOADING);
    second.resolve(answer('2'));
    await now();
    expect(bars()).toEqual([[2]]);
  });

  it('writes nothing of an answer that comes meanwhile', async () => {
    const first = later();
    api.mockReturnValueOnce(first.promise);
    const el = await card();
    el.remove();
    first.resolve(answer('1'));
    await now();
    expect(chartZone(el)).toEqual(LOADING);
    expect(bars()).toEqual([]);
  });

  it('asks nothing while it is away', async () => {
    const el = await card(FAN);
    el.remove();
    await reconfigure(el, TV);
    await give(el, house({'switch.tv': {state: 'off'}}));
    expect(api).not.toHaveBeenCalled();
    document.body.appendChild(el);
    await now();
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('remembers a failure', async () => {
    api.mockRejectedValue(new Error('500'));
    const el = await card();
    el.remove();
    document.body.appendChild(el);
    await now();
    expect(chartZone(el)).toEqual(FAILED);
    expect(api).toHaveBeenCalledTimes(1);
    expect(all(el, 'canvas')).toEqual([]);
  });
});
