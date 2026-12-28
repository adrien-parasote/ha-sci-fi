// @vitest-environment happy-dom
/** The floors, the header, the commands and the log of the water card, as the person in front of it meets them. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {
  type Card,
  all,
  drawn,
  setUpPage,
  settle,
  text,
} from './workbench-page.js';

type Raw = Record<string, unknown>;
interface Thing {
  readonly id: string;
  readonly state?: string;
  readonly attributes?: Raw;
  /** The area of its registry entry; the floor of the same name holds it. */
  readonly area?: string | null;
  readonly entry?: Raw;
}

const FLOORS = {
  loft: makeMockFloor({floor_id: 'loft', name: 'Loft', level: 2}),
  ground: makeMockFloor({icon: 'mdi:home-floor-0'}),
  first: makeMockFloor({floor_id: 'first', name: 'First Floor', level: 1}),
  empty: makeMockFloor({floor_id: 'empty', name: 'Empty Floor', level: 3}),
};
const TANK: Thing = {
  id: 'switch.tank',
  state: 'off',
  attributes: {friendly_name: 'Tank'},
  area: 'ground',
};
const SHOWER: Thing = {
  id: 'valve.shower',
  state: 'opening',
  attributes: {friendly_name: 'Shower'},
  area: 'first',
};
const HEATER: Thing = {
  id: 'switch.heater',
  state: 'off',
  attributes: {friendly_name: 'Heater'},
  area: 'loft',
};
const HOUSE = [HEATER, TANK, SHOWER];

let service: ReturnType<
  typeof vi.fn<
    (domain: string, name: string, data: unknown) => Promise<unknown>
  >
>;
let ask: ReturnType<typeof vi.fn<(message: Raw) => Promise<unknown>>>;

function home(things: readonly Thing[] = HOUSE, more: Raw = {}): Raw {
  const hass = makeMockHass({
    language: 'en',
    callService: service,
    allowImpossibleStates: true,
    floors: FLOORS,
    areas: Object.fromEntries(
      Object.keys(FLOORS).map((id) => [
        id,
        makeMockArea({area_id: id, name: id, floor_id: id}),
      ])
    ),
    entities: Object.fromEntries(
      things.map(({id, area = 'ground', entry}) => [
        id,
        makeMockEntityEntry({
          entity_id: id,
          area_id: area,
          labels: ['water'],
          ...entry,
        }),
      ])
    ),
    states: Object.fromEntries(
      things
        .filter(({state}) => state !== undefined)
        .map(({id, state, attributes = {}}) => [
          id,
          makeMockEntity({entity_id: id, state: state!, attributes}),
        ])
    ),
  }) as unknown as Raw;
  return {...hass, callWS: ask, ...more};
}

/** The same `hass` with some states replaced: the registries stay the same objects. */
const withStates = (hass: Raw, states: Record<string, Raw>): Raw => ({
  ...hass,
  states: {
    ...(hass.states as Raw),
    ...Object.fromEntries(
      Object.entries(states).map(([entity_id, state]) => [
        entity_id,
        makeMockEntity({entity_id, ...state}),
      ])
    ),
  },
});

async function open(config: Raw = {}, hass = home()): Promise<Card> {
  const el = document.createElement('sci-fi-water-management') as Card;
  el.setConfig({type: 'custom:sci-fi-water-management', ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await settle();
  return el;
}

async function give(el: Card, hass: Raw): Promise<void> {
  el.hass = hass;
  await settle();
}

const floors = (el: Card): string[] =>
  all(el, '.floor-hexa').map((floor) =>
    [
      floor.title,
      floor.querySelector<HTMLElement & {icon: string}>('sf-icon')!.icon,
      ...(floor.dataset.selected === 'true' ? ['selected'] : []),
      ...(floor.dataset.active === 'true' ? ['active'] : []),
    ].join(' ')
  );
const shown = (el: Card): (string | null)[] => [
  ...all(el, '.floor-title').map(text),
  ...all(el, '.entity-name').map(text),
];
const choose = async (el: Card, name: string): Promise<void> => {
  all(el, '.floor-hexa')
    .find((floor) => floor.title === name)!
    .click();
  await settle();
};
const accordions = (el: Card): (HTMLElement & {open: boolean})[] =>
  all(el, '.device-accordion') as (HTMLElement & {open: boolean})[];
const toggle = async (el: Card, index: number, to: boolean): Promise<void> => {
  accordions(el)[index]!.dispatchEvent(
    new CustomEvent('sf-accordion-toggle', {detail: {open: to}})
  );
  await settle();
};
const log = (el: Card): string[] =>
  all(el, '.log-entry').map(
    (row) => `${row.dataset.status} ${text(row.querySelector('.log-text'))}`
  );
const toasts = (el: Card): string[] =>
  all(all(el, 'sf-toast')[0]!, '.toast').map(
    (toast) =>
      `${toast.classList.contains('error') ? 'error' : 'success'} ${text(toast.querySelector('.toast-body'))}`
  );
/** Seconds since 1970, as the history gives them. */
const ago = (seconds: number): number => Date.now() / 1000 - seconds;

beforeEach(async () => {
  await setUpPage();
  service = vi.fn(() => Promise.resolve({}));
  ask = vi.fn(() => Promise.resolve({}));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the floors of the water card', () => {
  it('are those that hold water, from the lowest, the first one shown', async () => {
    const el = await open();
    expect(floors(el)).toEqual([
      'Ground Floor mdi:home-floor-0 selected',
      'First Floor mdi:floor-plan active',
      'Loft mdi:floor-plan',
    ]);
    expect(shown(el)).toEqual(['Ground Floor', 'Tank']);
  });

  it('show the one that is pressed, its accordions closed', async () => {
    const el = await open();
    await toggle(el, 0, true);
    expect(accordions(el)[0]!.open).toBe(true);
    await choose(el, 'First Floor');
    expect(floors(el)[1]).toBe('First Floor mdi:floor-plan selected active');
    expect(shown(el)).toEqual(['First Floor', 'Shower']);
    expect(accordions(el)[0]!.open).toBe(false);
    expect(all(el, '.log-console')).toEqual([]);
  });

  it.each([
    ['first', 'First Floor'],
    ['FIRST', 'First Floor'],
    ['fIrSt FlOoR', 'First Floor'],
    ['loft', 'Loft'],
    ['empty', 'Ground Floor'],
    ['nowhere', 'Ground Floor'],
    [undefined, 'Ground Floor'],
  ])('start on the one the configuration names: %s', async (name, floor) => {
    const el = await open({first_floor_to_render: name});
    expect(shown(el)[0]).toBe(floor);
  });

  it('start on the lowest one whose id or name is the configured one', async () => {
    const named = {
      ...FLOORS,
      ground: makeMockFloor({name: 'loft'}),
    };
    const el = await open(
      {first_floor_to_render: 'LOFT'},
      home(HOUSE, {floors: named})
    );
    expect(shown(el)).toEqual(['loft', 'Tank']);
  });

  it('take the first one when a floor has no name', async () => {
    const nameless = {
      ...FLOORS,
      ground: makeMockFloor({name: undefined as never}),
    };
    const el = await open(
      {first_floor_to_render: 'nowhere'},
      home(HOUSE, {floors: nameless})
    );
    expect(shown(el)).toEqual(['', 'Tank']);
  });

  it('leave the shown one once it holds no water, for the configured one', async () => {
    const el = await open({first_floor_to_render: 'loft'});
    await choose(el, 'First Floor');
    await give(el, home([HEATER, TANK]));
    expect(shown(el)).toEqual(['Loft', 'Heater']);
  });

  it('keep the shown one while the house is empty', async () => {
    const el = await open();
    await choose(el, 'First Floor');
    await give(el, home([]));
    expect(text(el.shadowRoot!.querySelector('ha-card'))).toBe(
      'No floor configured'
    );
    await give(el, home());
    expect(shown(el)).toEqual(['First Floor', 'Shower']);
  });

  it('follow a new configuration', async () => {
    const el = await open();
    el.setConfig({
      type: 'custom:sci-fi-water-management',
      first_floor_to_render: 'loft',
    });
    await settle();
    expect(shown(el)).toEqual(['Loft', 'Heater']);
  });

  it('light up for a running switch, never for a sensor on another floor', async () => {
    const hass = home();
    const el = await open({}, hass);
    await give(el, withStates(hass, {'switch.heater': {state: 'on'}}));
    expect(floors(el)[2]).toBe('Loft mdi:floor-plan active');
    await give(el, withStates(hass, {'valve.shower': {state: 'closed'}}));
    expect(floors(el)[1]).toBe('First Floor mdi:floor-plan');
  });

  it('do not light up for an entity without a state', async () => {
    const el = await open({}, home([{id: 'switch.lost'}]));
    expect(floors(el)).toEqual(['Ground Floor mdi:home-floor-0 selected']);
  });
});

describe('the equipment of the water card', () => {
  const devices = {
    pump: {id: 'pump', name: 'Pump', labels: ['water'], area_id: 'first'},
    tap: {id: 'tap', name: 'Tap', area_id: null},
  };

  it('is found by its label or that of its device, in its area or that of its device', async () => {
    const things: Thing[] = [
      {id: 'switch.own', state: 'on'},
      {
        id: 'switch.by_device',
        state: 'on',
        area: null,
        entry: {device_id: 'pump', labels: []},
      },
      {
        id: 'switch.moved',
        state: 'on',
        entry: {device_id: 'pump', labels: undefined},
      },
      {id: 'switch.nowhere', state: 'on', area: null},
      {id: 'switch.tap', state: 'on', area: null, entry: {device_id: 'tap'}},
      {
        id: 'switch.unlabelled',
        state: 'on',
        entry: {device_id: 'tap', labels: []},
      },
      {
        id: 'switch.lost_device',
        state: 'on',
        entry: {device_id: 'gone', labels: []},
      },
    ];
    const el = await open({}, home(things, {devices}));
    expect(shown(el)).toEqual(['Ground Floor', 'switch.moved', 'switch.own']);
    await choose(el, 'First Floor');
    expect(shown(el)).toEqual(['First Floor', 'switch.by_device']);
  });

  it('is found without a registry of devices', async () => {
    const things: Thing[] = [{...TANK, entry: {device_id: 'pump'}}];
    const el = await open({}, home(things, {devices: undefined}));
    expect(shown(el)).toEqual(['Ground Floor', 'Tank']);
    expect(accordions(el).map((group) => group.title)).toEqual(['Device']);
  });

  it('leaves out what the configuration ignores, and reads the label it names', async () => {
    const things: Thing[] = [
      TANK,
      {id: 'switch.hidden', state: 'on'},
      {id: 'switch.rain', state: 'on', entry: {labels: ['rain']}},
    ];
    expect(
      shown(await open({ignored_entities: ['switch.hidden']}, home(things)))
    ).toEqual(['Ground Floor', 'Tank']);
    expect(shown(await open({filter_label: 'rain'}, home(things)))).toEqual([
      'Ground Floor',
      'switch.rain',
    ]);
  });

  it('opens each accordion by itself, and closes it again', async () => {
    const things: Thing[] = [
      TANK,
      {id: 'switch.pump', state: 'on', entry: {device_id: 'pump'}},
    ];
    ask.mockResolvedValue({
      'switch.tank': [{s: 'on', lu: ago(5)}],
      'switch.pump': [{s: 'off', lu: ago(6)}],
    });
    const el = await open({}, home(things, {devices}));
    const state = (): boolean[] => accordions(el).map(({open: is}) => is);
    expect(state()).toEqual([false, false]);
    expect(log(el)).toEqual([]);
    await toggle(el, 0, true);
    expect(state()).toEqual([true, false]);
    expect(log(el)).toEqual(['success switch.pump -> OFF']);
    await toggle(el, 1, true);
    expect(log(el)).toEqual([
      'success switch.pump -> OFF',
      'running Tank -> ON',
    ]);
    await toggle(el, 0, false);
    expect(state()).toEqual([false, true]);
    expect(log(el)).toEqual(['running Tank -> ON']);
  });

  it('is drawn with the icon of its state, or with the configured one', async () => {
    const hass = home([TANK, {id: 'switch.lost'}]);
    const el = await open({default_icon: 'mdi:pipe'}, hass);
    const icon = all(el, '.entity-row ha-state-icon') as (HTMLElement & Raw)[];
    expect(icon).toHaveLength(1);
    expect(icon[0]!.hass).toBe(hass);
    expect(icon[0]!.stateObj).toBe((hass.states as Raw)['switch.tank']);
    expect(
      (all(el, '.entity-row sf-icon') as (HTMLElement & Raw)[]).map(
        (drawing) => drawing.icon
      )
    ).toEqual(['mdi:pipe']);
  });

  it('is drawn as it always was', async () => {
    ask.mockResolvedValue({'switch.tank': [{s: 'on', lu: ago(60)}]});
    const el = await open();
    await toggle(el, 0, true);
    expect(drawn(el)).toMatchSnapshot();
  });
});

describe('the commands of the water card', () => {
  const press = async (el: Card): Promise<void> => {
    all(el, 'sf-toggle-switch')[0]!.dispatchEvent(
      new CustomEvent('sf-toggle-change', {detail: {}})
    );
    await vi.advanceTimersByTimeAsync(30);
  };

  it.each([
    ['switch.a', 'on', ['switch', 'turn_off'], 'Turned off'],
    ['switch.a', 'off', ['switch', 'turn_on'], 'Turned on'],
    ['valve.a', 'open', ['valve', 'close_valve'], 'Turned off'],
    ['valve.a', 'closed', ['valve', 'open_valve'], 'Turned on'],
    ['automation.a', 'on', ['automation', 'turn_off'], 'Turned off'],
    ['input_boolean.a', 'off', ['input_boolean', 'turn_on'], 'Turned on'],
    ['light.a', 'on', ['homeassistant', 'turn_off'], 'Turned off'],
    ['fan.a', 'off', ['homeassistant', 'turn_on'], 'Turned on'],
  ])('%s that is %s', async (id, state, called, told) => {
    const el = await open({}, home([{id, state}]));
    await press(el);
    expect(service.mock.calls).toEqual([[...called, {entity_id: id}]]);
    expect(toasts(el)).toEqual([`success ${told}`]);
  });

  it('tell why Home Assistant refused, and nothing else', async () => {
    service.mockRejectedValue(new Error('Valve is stuck'));
    const el = await open();
    await press(el);
    expect(toasts(el)).toEqual(['error Valve is stuck']);
  });

  it('choose the option of a list', async () => {
    const el = await open(
      {},
      home([
        {
          id: 'select.mode',
          state: 'eco',
          attributes: {options: ['eco', 'full']},
        },
      ])
    );
    const list = all(el, 'select')[0] as HTMLSelectElement;
    list.value = 'full';
    list.dispatchEvent(new Event('change'));
    await vi.advanceTimersByTimeAsync(30);
    expect(service.mock.calls).toEqual([
      ['select', 'select_option', {entity_id: 'select.mode', option: 'full'}],
    ]);
    expect(toasts(el)).toEqual(['success Option changed']);
  });
});

describe('the header of the water card', () => {
  const taps = (el: Card): unknown[] => {
    const seen: unknown[] = [];
    el.addEventListener('hass-action', (event) =>
      seen.push((event as CustomEvent).detail)
    );
    return seen;
  };
  const title = (el: Card): HTMLElement => all(el, '.header-text')[0]!;

  it('names the card and does nothing by itself', async () => {
    const el = await open();
    const seen = taps(el);
    let clicks = 0;
    el.addEventListener('click', () => (clicks += 1));
    title(el).click();
    expect(text(title(el))).toBe('Water Management');
    expect(title(el).className.trim()).toBe('header-text');
    expect([seen, clicks]).toEqual([[], 1]);
  });

  it('runs the action it is given, and keeps the click', async () => {
    const tap_action = {action: 'navigate', navigation_path: '/water'};
    const el = await open({header_message: 'My water', tap_action});
    const seen = taps(el);
    let clicks = 0;
    el.addEventListener('click', () => (clicks += 1));
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
    });
    title(el).dispatchEvent(click);
    expect(text(title(el))).toBe('My water');
    expect(title(el).classList.contains('clickable')).toBe(true);
    expect(click.defaultPrevented).toBe(true);
    expect(clicks).toBe(0);
    expect(seen).toEqual([
      {config: expect.objectContaining({tap_action}), action: 'tap'},
    ]);
  });

  it.each([
    ['above_horizon', 'sf:sunny-day'],
    ['below_horizon', 'sf:sunny-night'],
    [undefined, 'sf:sunny-day'],
  ])('draws the sky of a sun %s', async (state, icon) => {
    const hass = home();
    const el = await open({}, hass);
    await give(el, state ? withStates(hass, {'sun.sun': {state}}) : hass);
    expect(
      all(el, '.weather-icon sf-icon').map((sky) => sky.getAttribute('icon'))
    ).toEqual([icon]);
  });
});

describe('the log of the water card', () => {
  it('names an entity as it is called when the answer comes', async () => {
    let answer!: (rows: unknown) => void;
    ask.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    const hass = home();
    const el = await open({}, hass);
    await toggle(el, 0, true);
    await give(
      el,
      withStates(hass, {
        'switch.tank': {state: 'off', attributes: {friendly_name: 'Cistern'}},
      })
    );
    answer({'switch.tank': [{s: 'on', lu: ago(1)}]});
    await settle();
    expect(log(el)).toEqual(['running Cistern -> ON']);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('is drawn when it comes along with a state the card does not show', async () => {
    let answer!: (rows: unknown) => void;
    ask.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    const hass = home();
    const el = await open({}, hass);
    await toggle(el, 0, true);
    expect(all(el, '.log-scanner')).toHaveLength(1);
    // Every turn of the queue around the answer: the two meet in one update in one of them.
    let count = 0;
    const others = (async () => {
      for (; count < 20; count++) {
        el.hass = withStates(hass, {'sensor.other': {state: String(count)}});
        await Promise.resolve();
      }
    })();
    answer({'switch.tank': [{s: 'on', lu: ago(1)}]});
    await others;
    await settle();
    expect(log(el)).toEqual(['running Tank -> ON']);
    expect(all(el, '.log-scanner')).toEqual([]);
    expect(all(el, '.floor-sync-btn.syncing')).toEqual([]);
  });

  it('reads the kind of a sensor when it is drawn, and keeps the one it had', async () => {
    const leak: Thing = {id: 'sensor.leak', state: 'on', attributes: {}};
    ask.mockResolvedValue({
      'sensor.leak': [
        {s: 'on', lu: ago(1)},
        {s: 'unknown', lu: ago(2)},
        {s: 'OFF', lu: ago(3)},
      ],
    });
    const hass = home([leak]);
    const el = await open({}, hass);
    await toggle(el, 0, true);
    const last = [
      'warning sensor.leak -> UNKNOWN',
      'success sensor.leak -> OFF',
    ];
    expect(log(el)).toEqual(['running sensor.leak -> ON', ...last]);
    await give(
      el,
      withStates(hass, {
        'sensor.leak': {state: 'on', attributes: {device_class: 'moisture'}},
      })
    );
    expect(log(el)).toEqual(['warning sensor.leak -> ON', ...last]);
  });

  it('does not take a switch of the moisture kind for a leak', async () => {
    const pump: Thing = {
      id: 'switch.pump',
      state: 'on',
      attributes: {device_class: 'moisture'},
    };
    ask.mockResolvedValue({'switch.pump': [{s: 'on', lu: ago(1)}]});
    const el = await open({}, home([pump]));
    await toggle(el, 0, true);
    expect(log(el)).toEqual(['running switch.pump -> ON']);
  });

  it.each([
    ['its event', 'moisture', undefined],
    ['the state it had', undefined, 'moisture'],
  ])(
    'keeps the alert of a leak read from the logbook once its entity is gone, by the kind of %s',
    async (_, ofEvent, ofState) => {
      ask.mockRejectedValueOnce(new Error('gone')).mockResolvedValue([
        {
          entity_id: 'sensor.leak',
          state: 'on',
          when: new Date().toISOString(),
          device_class: ofEvent,
        },
      ]);
      const hass = home([
        {id: 'sensor.leak', state: 'on', attributes: {device_class: ofState}},
      ]);
      const el = await open({}, hass);
      await give(el, {...hass, states: {}});
      await toggle(el, 0, true);
      expect(log(el)).toEqual(['warning sensor.leak -> ON']);
    }
  );

  it('counts its fifty rows after the filter, the alerts of an older day included', async () => {
    ask.mockResolvedValue({
      'switch.tank': [
        ...Array.from({length: 55}, (_, i) => ({s: 'on', lu: ago(i)})),
        ...Array.from({length: 55}, (_, i) => ({
          s: 'unavailable',
          lu: ago(100 + i),
        })),
      ],
    });
    const el = await open();
    await toggle(el, 0, true);
    expect(new Set(log(el))).toEqual(new Set(['running Tank -> ON']));
    all(el, '.log-filter-btn')[1]!.click();
    await settle();
    expect(log(el)).toEqual(
      Array.from({length: 50}, () => 'warning Tank -> UNAVAILABLE')
    );
  });

  it('keeps the chosen filter from one floor to the next', async () => {
    ask.mockResolvedValue({'valve.shower': [{s: 'open', lu: ago(1)}]});
    const el = await open();
    await toggle(el, 0, true);
    all(el, '.log-filter-btn')[1]!.click();
    await choose(el, 'First Floor');
    await toggle(el, 0, true);
    expect(log(el)).toEqual([]);
    all(el, '.log-filter-btn')[0]!.click();
    await settle();
    expect(log(el)).toEqual(['running Shower -> OPEN']);
  });

  it('shows no time for a row whose time is not one', async () => {
    ask.mockResolvedValue({
      'switch.tank': [{s: 'on', last_changed: 'yesterday'}],
    });
    const el = await open();
    await toggle(el, 0, true);
    expect(text(all(el, '.log-time')[0])).toBe('[00/00 00:00]');
  });

  it('is asked again only for another set of entities', async () => {
    const hass = home();
    const el = await open({}, hass);
    expect(ask).toHaveBeenCalledTimes(1);
    await give(el, withStates(hass, {'switch.tank': {state: 'on'}}));
    expect(ask).toHaveBeenCalledTimes(1);
    await give(el, home([...HOUSE, {id: 'switch.new', state: 'on'}]));
    expect(ask.mock.calls.map(([message]) => message.entity_ids)).toEqual([
      ['switch.tank'],
      ['switch.tank', 'switch.new'],
    ]);
  });

  it('forgets the rows of a set of entities once another one is asked', async () => {
    ask.mockResolvedValueOnce({'switch.tank': [{s: 'on', lu: ago(1)}]});
    const el = await open();
    await toggle(el, 0, true);
    expect(log(el)).toHaveLength(1);
    ask.mockRejectedValue(new Error('gone'));
    await give(el, home([...HOUSE, {id: 'switch.new', state: 'on'}]));
    expect(log(el)).toEqual([]);
    expect(text(all(el, '.log-offline')[0])).toBe('[ OFFLINE ]');
    expect(all(el, '.log-console')[0]!.className.trim()).toBe(
      'log-console offline'
    );
  });

  it('asks through the connection when hass has no call of its own', async () => {
    const hass = home(HOUSE, {callWS: undefined});
    (hass.connection as Raw).sendMessagePromise = ask;
    await open({}, hass);
    expect(ask.mock.calls[0]![0]).toMatchObject({
      type: 'history/history_during_period',
      entity_ids: ['switch.tank'],
    });
  });
});

describe('the water card in French', () => {
  it('says all of it in French', async () => {
    await setLocale('fr');
    ask.mockRejectedValue(new Error('gone'));
    const hass = home([
      TANK,
      {id: 'select.gone'},
      {id: 'select.bare', state: 'x'},
      {id: 'select.new', state: 'unknown', attributes: {options: ['a']}},
      {id: 'sensor.gone'},
    ]);
    const el = await open({}, {...hass, locale: {language: 'fr'}});
    await toggle(el, 0, true);
    expect(text(el.shadowRoot!.querySelector('.container'))).toMatchSnapshot();
  });
});

describe('what Lovelace asks the water card', () => {
  it('its height, its first configuration and its editor', () => {
    const el = document.createElement('sci-fi-water-management') as Card & {
      getCardSize(): number;
    };
    const card = customElements.get('sci-fi-water-management') as unknown as {
      getStubConfig(): unknown;
      getConfigElement(): HTMLElement;
    };
    expect(el.getCardSize()).toBe(3);
    el.setConfig({type: 'custom:sci-fi-water-management'});
    expect(el.getCardSize()).toBe(7);
    expect(card.getStubConfig()).toEqual({
      type: 'custom:sci-fi-water-management',
    });
    expect(card.getConfigElement().localName).toBe(
      'sci-fi-water-management-editor'
    );
  });

  it('nothing without hass, and a word without a configuration', async () => {
    const el = document.createElement('sci-fi-water-management') as Card;
    document.body.appendChild(el);
    await settle();
    expect(text(el.shadowRoot)).toBe('');
    el.hass = home();
    await settle();
    expect(text(el.shadowRoot)).toContain('configuration is missing');
    expect(ask).not.toHaveBeenCalled();
  });
});
