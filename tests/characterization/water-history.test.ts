// @vitest-environment happy-dom
/**
 * The history the water card shows for the floor it draws, whatever the server answers.
 */
import {
  type Mock,
  type MockInstance,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import '../../src/cards/water/sci-fi-water-management.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {type Card, all, text} from './workbench-page.js';

const HISTORY = 'history/history_during_period';
const NOW = new Date(2026, 10, 5, 14, 32, 0);

type Message = {type: string; entity_ids: string[]; start_time: string};
type Answer = (message: Message) => Promise<unknown>;

let history: Mock<Answer>;
let logbook: Mock<Answer>;
let warn: MockInstance;

const secondsAgo = (seconds: number): number =>
  Math.floor(NOW.getTime() / 1000) - seconds;
const rowsOf = (
  id: string,
  ...rows: [state: string, ago: number][]
): Record<string, unknown> => ({
  [id]: rows.map(([s, ago]) => ({s, lu: secondsAgo(ago)})),
});

function hassWith(
  entities: readonly [id: string, name: string, floor: string][],
  stateless: readonly string[] = []
): unknown {
  const floors = {
    ground: makeMockFloor(),
    first: makeMockFloor({floor_id: 'first', name: 'First Floor', level: 1}),
  };
  const areas = {
    ground: makeMockArea({area_id: 'ground', floor_id: 'ground'}),
    first: makeMockArea({area_id: 'first', name: 'Bedroom', floor_id: 'first'}),
  };
  const entries = entities.map(([entity_id, , area_id]) => [
    entity_id,
    makeMockEntityEntry({entity_id, area_id, labels: ['water']}),
  ]);
  const states = entities
    .filter(([id]) => !stateless.includes(id))
    .map(([entity_id, friendly_name]) => [
      entity_id,
      makeMockEntity({entity_id, attributes: {friendly_name}}),
    ]);
  const hass = makeMockHass({
    floors,
    areas,
    entities: Object.fromEntries(entries),
    states: Object.fromEntries(states),
    language: 'en',
  }) as unknown as Record<string, unknown>;
  hass.callWS = (message: Message) =>
    message.type === HISTORY ? history(message) : logbook(message);
  return hass;
}

const VALVE = ['switch.valve', 'Valve', 'ground'] as const;
const UPSTAIRS = ['switch.shower', 'Shower', 'first'] as const;

const wait = async (ms = 0): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
};

function create(): Card {
  const el = document.createElement('sci-fi-water-management') as Card;
  el.setConfig({
    type: 'custom:sci-fi-water-management',
    filter_label: 'water',
    first_floor_to_render: 'ground',
  });
  return el;
}

async function open(el: Card): Promise<void> {
  await wait();
  el.shadowRoot!.querySelector('sf-editor-accordion')!.dispatchEvent(
    new CustomEvent('sf-accordion-toggle', {detail: {open: true}})
  );
  await wait();
}

async function mount(hass: unknown = hassWith([[...VALVE]])): Promise<Card> {
  const el = create();
  el.hass = hass;
  document.body.appendChild(el);
  await open(el);
  return el;
}

const find = (el: Card, selector: string): HTMLElement | null =>
  el.shadowRoot!.querySelector(selector);
/** The text at a selector, null where the card draws nothing there. */
const textAt = (el: Card, selector: string): string | null => {
  const found = find(el, selector);
  return found && text(found);
};
const log = (el: Card): string[] => all(el, '.log-entry').map(text);
const refresh = (el: Card): void => find(el, '.floor-sync-btn')!.click();
/** What stands for the log: its badge, the scan under way, the sentence of an empty log. */
const state = (el: Card): unknown => ({
  badge: textAt(el, '.log-offline'),
  scanning:
    find(el, '.log-scanner') !== null &&
    find(el, '.floor-sync-btn.syncing') !== null,
  empty: textAt(el, '.empty-log'),
});

const IDLE = {badge: null, scanning: false, empty: null};

/** What the history itself wrote to the console. */
const warned = (): unknown[][] =>
  warn.mock.calls.filter(
    ([text]) => /water/i.test(String(text)) && !/^Element /.test(String(text))
  );

// As on a Home Assistant page.
beforeAll(() => {
  if (!customElements.get('ha-icon'))
    customElements.define('ha-icon', class extends HTMLElement {});
});

beforeEach(async () => {
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date'], now: NOW});
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  history = vi.fn<Answer>(() =>
    Promise.resolve(rowsOf('switch.valve', ['off', 120], ['on', 60]))
  );
  logbook = vi.fn<Answer>(() => Promise.resolve([]));
  await setLocale('en');
});

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the history of the floor', () => {
  it('is asked once, for the last seven days, and shown newest first', async () => {
    const el = await mount();
    expect(history).toHaveBeenCalledTimes(1);
    const asked = history.mock.calls[0]![0];
    expect([asked.entity_ids, asked.start_time]).toEqual([
      ['switch.valve'],
      new Date(NOW.getTime() - 7 * 24 * 3600 * 1000).toISOString(),
    ]);
    expect(log(el)).toEqual([
      expect.stringMatching(/^\[05\/11 14:31\] .* Valve -> ON$/),
      expect.stringMatching(/^\[05\/11 14:30\] .* Valve -> OFF$/),
    ]);
    expect(state(el)).toEqual(IDLE);
    expect(logbook).not.toHaveBeenCalled();
    expect(warned()).toEqual([]);
  });

  it('is the same when Home Assistant arrives after the card is on the page', async () => {
    const el = create();
    document.body.appendChild(el);
    await wait(100);
    el.hass = hassWith([[...VALVE]]);
    await open(el);
    await wait(1000);
    expect(log(el)).toHaveLength(2);
    expect(state(el)).toEqual(IDLE);
  });

  it('leaves out the entities that have no event to tell, and asks nothing when none has', async () => {
    await mount(hassWith([[...VALVE], ['select.mode', 'Mode', 'ground']]));
    expect(history.mock.calls.map(([message]) => message.entity_ids)).toEqual([
      ['switch.valve'],
    ]);
    history.mockClear();
    const el = await mount(hassWith([['select.mode', 'Mode', 'ground']]));
    expect([history.mock.calls.length, logbook.mock.calls.length]).toEqual([
      0, 0,
    ]);
    expect(state(el)).toEqual({...IDLE, empty: 'No events recorded.'});
  });

  it('comes from the logbook when the recorder refuses', async () => {
    const refusal = new Error('no recorder');
    history.mockRejectedValue(refusal);
    logbook.mockResolvedValue([
      {
        entity_id: 'switch.valve',
        state: 'on',
        when: NOW.toISOString(),
        name: 'From the logbook',
      },
    ]);
    const el = await mount();
    expect(log(el)).toEqual([
      expect.stringContaining('From the logbook -> ON'),
    ]);
    expect(state(el)).toEqual(IDLE);
    expect(warned()).toEqual([
      ['[SciWater] history API failed, falling back to logbook:', refusal],
    ]);
  });

  it('keeps its rows while it is refreshed, under the scan', async () => {
    const el = await mount();
    let answer!: (rows: unknown) => void;
    history.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    refresh(el);
    await wait();
    expect(state(el)).toEqual({...IDLE, scanning: true});
    answer(rowsOf('switch.valve', ['on', 5]));
    await wait();
    expect(log(el)).toHaveLength(1);
    expect(state(el)).toEqual(IDLE);
  });

  it('draws the icon of the config for an entity without a state', async () => {
    const el = await mount(hassWith([[...VALVE]], ['switch.valve']));
    expect(
      (find(el, '.entity-row sf-icon') as {icon?: string} | null)?.icon
    ).toBe('mdi:water');
    expect(find(el, '.floor-sync-btn sf-icon')?.getAttribute('icon')).toBe(
      'mdi:refresh'
    );
  });
});

describe('a history no source gives', () => {
  beforeEach(() => {
    logbook.mockRejectedValue(new Error('no logbook'));
  });

  it('is told offline, tried again once after five seconds, then left alone', async () => {
    history.mockRejectedValue(new Error('no recorder'));
    const el = await mount();
    expect(state(el)).toEqual({
      badge: '[ OFFLINE ]',
      scanning: false,
      empty: 'History unavailable',
    });
    expect(warned().pop()).toEqual([
      'Sci-Fi Water: Failed to fetch history',
      expect.objectContaining({message: 'no logbook'}),
    ]);
    expect(history).toHaveBeenCalledTimes(1);
    await wait(4999);
    expect(history).toHaveBeenCalledTimes(1);
    await wait(1);
    expect(history).toHaveBeenCalledTimes(2);
    await wait(60_000);
    expect(history).toHaveBeenCalledTimes(2);
  });

  it('keeps the last rows with the time they were read', async () => {
    const el = await mount();
    history.mockRejectedValue(new Error('no recorder'));
    await wait(120_000);
    refresh(el);
    await wait();
    expect(log(el)).toHaveLength(2);
    expect(state(el)).toEqual({...IDLE, badge: '[ OFFLINE · 14:32 ]'});
    history.mockResolvedValue(rowsOf('switch.valve', ['on', 0]));
    await wait(5000);
    expect(log(el)).toHaveLength(1);
    expect(state(el)).toEqual(IDLE);
  });

  it('is not tried again by a card that left the page, and is as soon as it returns', async () => {
    history.mockRejectedValue(new Error('no recorder'));
    const el = await mount();
    el.remove();
    await wait(60_000);
    expect(history).toHaveBeenCalledTimes(1);
    document.body.appendChild(el);
    await wait();
    expect(history).toHaveBeenCalledTimes(2);
  });

  it('is not tried again when it fails after the card left the page', async () => {
    let refuse!: (why: Error) => void;
    history.mockReturnValue(
      new Promise((_, reject) => {
        refuse = reject;
      })
    );
    const el = await mount();
    el.remove();
    refuse(new Error('no recorder'));
    await wait(60_000);
    expect(logbook).toHaveBeenCalledTimes(1);
    expect(history).toHaveBeenCalledTimes(1);
  });

  it('a refresh replaces the attempt that was waiting', async () => {
    history.mockRejectedValue(new Error('no recorder'));
    const el = await mount();
    await wait(3000);
    refresh(el);
    await wait(4999);
    expect(history).toHaveBeenCalledTimes(2);
    await wait(1);
    expect(history).toHaveBeenCalledTimes(3);
  });
});

describe('an answer that comes late', () => {
  const twoFloors = (): unknown => hassWith([[...VALVE], [...UPSTAIRS]]);

  /** Leaves the first floor's request pending, goes upstairs, and lets that floor be read. */
  async function leaveBehind(): Promise<{
    el: Card;
    answers: {resolve(rows: unknown): void; reject(why: Error): void};
  }> {
    let answers!: {resolve(rows: unknown): void; reject(why: Error): void};
    history.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        answers = {resolve, reject};
      })
    );
    const el = await mount(twoFloors());
    history.mockResolvedValue(rowsOf('switch.shower', ['on', 10]));
    find(el, '.floor-hexa[aria-label="First Floor"]')!.click();
    await open(el);
    return {el, answers};
  }

  it('does not replace the rows of the floor chosen since', async () => {
    const {el, answers} = await leaveBehind();
    answers.resolve(
      rowsOf('switch.shower', ['off', 1], ['off', 2], ['off', 3])
    );
    await wait();
    expect(log(el)).toEqual([expect.stringContaining('Shower -> ON')]);
    expect(state(el)).toEqual(IDLE);
  });

  it('does not tell offline the floor chosen since', async () => {
    logbook.mockRejectedValue(new Error('no logbook'));
    const {el, answers} = await leaveBehind();
    answers.reject(new Error('late'));
    await wait();
    expect(state(el)).toEqual(IDLE);
    await wait(60_000);
    expect(history).toHaveBeenCalledTimes(2);
  });

  it('does not end the scan of the floor chosen since', async () => {
    let first!: (rows: unknown) => void;
    history.mockReturnValueOnce(
      new Promise((resolve) => {
        first = resolve;
      })
    );
    const el = await mount(twoFloors());
    history.mockReturnValue(new Promise(() => {}));
    find(el, '.floor-hexa[aria-label="First Floor"]')!.click();
    await open(el);
    first({});
    await wait();
    expect(state(el)).toEqual({...IDLE, scanning: true});
  });
});
