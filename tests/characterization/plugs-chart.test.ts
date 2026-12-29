// @vitest-environment happy-dom
/** What the plugs card hands to Chart.js, and how long each chart lives. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Api,
  type Changes,
  DrawnChart,
  FAN,
  LAMP,
  type Raw,
  TV,
  alive,
  bars,
  chartZone,
  choose,
  give,
  home,
  now,
  one,
  open,
  points,
  reconfigure,
  setUpCanvas,
} from './plugs-page.js';
import {all, setUpPage} from './workbench-page.js';

vi.mock('chart.js/auto', async () => ({
  default: (await import('./plugs-page.js')).DrawnChart,
}));

let api: ReturnType<typeof vi.fn<Api>>;

const house = (changes: Changes = {}) => home(changes, {api});
const card = (...devices: Raw[]) =>
  open(devices.length > 0 ? devices : [TV], house());
const chart = () => DrawnChart.every[DrawnChart.every.length - 1]!.config;
const at = (day: number, hour: number, minute: number, second = 0): string =>
  new Date(2026, 5, day, hour, minute, second).toISOString();
const read = async (...given: unknown[]): Promise<void> => {
  api.mockResolvedValue([given]);
  await card();
};

beforeEach(async () => {
  await setUpPage();
  setUpCanvas();
  api = vi.fn<Api>((_method, path) =>
    Promise.resolve([points(path.includes('tv') ? ['1', '2'] : ['7'])])
  );
});
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the bars of the power chart', () => {
  it('are the highest reading of each minute, with two decimals', async () => {
    await read(
      {last_changed: at(14, 13, 5, 1), state: '10'},
      {last_changed: at(14, 13, 5, 30), state: '30.456'},
      {last_changed: at(14, 13, 5, 59), state: '20'},
      {last_changed: at(14, 13, 6), state: '-4'},
      {last_changed: at(14, 13, 7), state: '0'},
      {last_changed: at(14, 13, 8), state: '12.5 W'}
    );
    expect(bars()).toEqual([[30.46, -4, 0, 12.5]]);
    expect(chart().data.labels).toHaveLength(4);
  });

  it('leave out what is not a reading', async () => {
    const last_changed = at(14, 13, 5);
    await read(
      null,
      42,
      'on',
      {},
      {last_changed, state: 5},
      {last_changed, state: 'unavailable'},
      {last_changed, state: 'NaN'},
      {last_changed, state: 'Infinity'},
      {last_changed: 'yesterday', state: '6'},
      {last_changed: 1781000000000, state: '7'},
      {state: '8'},
      {last_changed, state: '9'}
    );
    expect(bars()).toEqual([[9]]);
  });

  it('are the 5000 most recent readings', async () => {
    const values = Array.from({length: 5001}, (_, i) => String(i));
    await read(...points(values, new Date(2026, 5, 11, 12)));
    const [drawn] = bars();
    expect([drawn!.length, drawn![0], drawn![4999]]).toEqual([5000, 1, 5000]);
  });

  it('are counted once what is not a reading is left out', async () => {
    const values = Array.from({length: 5000}, (_, i) => String(i));
    await read(...points(values, new Date(2026, 5, 11, 12)), {
      last_changed: at(15, 11, 0),
      state: 'unavailable',
    });
    expect(bars()[0]).toHaveLength(5000);
  });

  it('carry their date and their time, midnight its date alone', async () => {
    const times = [at(14, 23, 59), at(15, 0, 0), at(15, 0, 1), at(15, 1, 0)];
    await read(...times.map((last_changed) => ({last_changed, state: '1'})));
    const label = (time: string, midnight = false): string => {
      const date = new Date(time);
      const hour = date.toLocaleTimeString([], {timeStyle: 'short'});
      return date.toLocaleDateString() + (midnight ? '' : `-${hour}`);
    };
    expect(chart().data.labels).toEqual([
      label(times[0]!),
      label(times[1]!, true),
      label(times[2]!),
      label(times[3]!),
    ]);
  });
});

describe('the look of the power chart', () => {
  type Animation = {delay(context: Raw): number};
  type Scales = {
    x: {ticks: {callback(this: Raw, value: number, index: number): unknown}};
  };
  type Tooltip = {
    callbacks: {
      title(items: Raw[]): string;
      label(context: Raw): string;
    };
  };

  it('is handed over whole', async () => {
    await card();
    const {type, data, options} = chart();
    expect({type, datasets: data.datasets, options}).toMatchSnapshot();
  });

  it('raises its bars one after the other', async () => {
    await card();
    const {delay} = chart().options.animation as Animation;
    const bar = {type: 'data', mode: 'default', dataIndex: 3, datasetIndex: 1};
    expect(delay(bar)).toBe(40);
    expect(delay({...bar, type: 'dataset'})).toBe(0);
    expect(delay({...bar, mode: 'resize'})).toBe(0);
  });

  it('does not move for a person who asked for less motion', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({matches: true} as never);
    await card();
    expect(chart().options.animation).toBe(false);
  });

  it('writes a label at each third of its axis', async () => {
    await card();
    const {callback} = (chart().options.scales as Scales).x.ticks;
    const axis = {max: 10, getLabelForValue: (value: number) => `at ${value}`};
    const written = Array.from({length: 11}, (_, i) =>
      callback.call(axis, i * 2, i)
    );
    expect(written).toEqual([
      'at 0',
      null,
      null,
      'at 6',
      null,
      null,
      'at 12',
      null,
      null,
      'at 18',
      null,
    ]);
  });

  it.each([1, 2, 3, 4])(
    'O4: writes a label under each of %i bars',
    async (count) => {
      await card();
      const {callback} = (chart().options.scales as Scales).x.ticks;
      const axis = {
        max: count - 1,
        getLabelForValue: (value: number) => `at ${value}`,
      };
      const bars = Array.from({length: count}, (_, i) => i);
      expect(bars.map((i) => callback.call(axis, i, i))).toEqual(
        bars.map((i) => `at ${i}`)
      );
    }
  );

  it('says the reading under the pointer, in the language of the person', async () => {
    await card();
    const {title, label} = (chart().options.plugins as {tooltip: Tooltip})
      .tooltip.callbacks;
    expect(title([{label: 'noon'}])).toBe('Power (noon)');
    expect(title([])).toBe('Power ()');
    expect(label({raw: 12.5})).toBe('12.5');
    await setLocale('fr');
    expect(title([{label: 'midi'}])).toMatchSnapshot();
  });
});

describe('the life of the power chart', () => {
  it('goes on while the states change', async () => {
    const el = await card();
    await give(el, house({'switch.tv': {state: 'off'}}));
    expect(bars()).toEqual([[1, 2]]);
    expect(alive()).toEqual([[1, 2]]);
  });

  it('is drawn on one canvas, inside its zone', async () => {
    const el = await card(TV, LAMP);
    await choose(el, 1);
    await choose(el, 0);
    const canvas = one(el, '.chart-container > canvas');
    expect(DrawnChart.every.map(({ctx}) => ctx.canvas)).toEqual([
      canvas,
      canvas,
      canvas,
    ]);
  });

  it('ends when another plug is shown, and starts again without a request', async () => {
    const el = await card(TV, LAMP, FAN);
    await choose(el, 1);
    expect(alive()).toEqual([[7]]);
    await choose(el, 2);
    expect(alive()).toEqual([]);
    expect(chartZone(el)).toEqual([]);
    await choose(el, 0);
    expect(alive()).toEqual([[1, 2]]);
    expect(DrawnChart.every.map(({destroyed}) => destroyed)).toEqual([1, 1, 0]);
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('ends when the plug shown next has nothing to draw', async () => {
    const el = await card(TV, LAMP);
    api.mockResolvedValue([]);
    await choose(el, 1);
    expect(alive()).toEqual([]);
    expect(chartZone(el)).toEqual(['No power data to display']);
  });

  it('starts again with a new configuration', async () => {
    const el = await card(TV);
    await reconfigure(el, {...TV, name: 'Screen'});
    expect(alive()).toEqual([[1, 2]]);
    expect(bars()).toHaveLength(2);
    await reconfigure(el);
    expect(alive()).toEqual([]);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('ends with the entities of the card, and comes back with them', async () => {
    const el = await card(LAMP);
    await give(el, house({'switch.lamp': null, 'sensor.lamp_power': null}));
    expect(all(el, '.chart-container')).toEqual([]);
    expect(alive()).toEqual([]);
    await give(el, house());
    expect(alive()).toEqual([[7]]);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('ends with the card, and starts again when it is back, without a request', async () => {
    const el = await card();
    el.remove();
    expect(alive()).toEqual([]);
    await give(el, house({'switch.tv': {state: 'off'}}));
    expect(bars()).toHaveLength(1);
    document.body.appendChild(el);
    await now();
    expect(alive()).toEqual([[1, 2]]);
    expect(api).toHaveBeenCalledTimes(1);
  });

  it('waits for a canvas that can be drawn on', async () => {
    const context = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);
    const el = await card();
    expect(bars()).toEqual([]);
    expect(chartZone(el)).toEqual(['chart block']);
    context.mockImplementation(function (this: HTMLCanvasElement) {
      return {canvas: this} as never;
    });
    await give(el, house({'switch.tv': {state: 'off'}}));
    expect(alive()).toEqual([[1, 2]]);
    expect(all(el, 'canvas')).toHaveLength(1);
  });
});
