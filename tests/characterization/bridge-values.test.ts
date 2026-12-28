// @vitest-environment happy-dom
/** The figures the bridge shows, its slider, and what it does with an entity that is not there. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {type Card, setUpPage, settle} from './workbench-page.js';

type States = Record<
  string,
  [state: string, attributes?: Record<string, unknown>]
>;
type Service = (
  domain: string,
  service: string,
  data: unknown
) => Promise<unknown>;

interface Gauge extends Element {
  val: unknown;
  max: unknown;
  threshold: unknown;
}

let service: ReturnType<typeof vi.fn<Service>>;

const hassOf = (states: States): unknown =>
  makeMockHass({
    language: 'en',
    callService: service,
    allowImpossibleStates: true,
    states: Object.fromEntries(
      Object.entries(states).map(([entity_id, [state, attributes = {}]]) => [
        entity_id,
        makeMockEntity({entity_id, state, attributes}),
      ])
    ),
  });

async function bridge(
  config: Record<string, unknown>,
  states: States
): Promise<Card> {
  const el = document.createElement('sci-fi-bridge') as Card;
  el.setConfig({type: 'custom:sci-fi-bridge', ...config});
  el.hass = hassOf(states);
  document.body.appendChild(el);
  await settle();
  return el;
}

const section = (el: Card, name: string): ShadowRoot =>
  el.shadowRoot!.querySelector(`sf-bridge-${name}`)!.shadowRoot!;
const text = (el: Element | null): string =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const toasts = (el: Card): string[] =>
  [
    ...el
      .shadowRoot!.querySelector('sf-toast')!
      .shadowRoot!.querySelectorAll('.toast-body'),
  ].map(text);

beforeEach(async () => {
  await setUpPage();
  service = vi.fn<Service>(() => Promise.resolve({}));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the vehicle', () => {
  it.each([
    ['0', '0 W', 'Not connected'],
    ['0.5', '0.5 W', 'Charging'],
    ['999', '999 W', 'Charging'],
    ['1000', '1.0 kW', 'Charging'],
    ['1050', '1.1 kW', 'Charging'],
    ['1449', '1.4 kW', 'Charging'],
    ['unavailable', '-- W', 'Unavailable'],
  ])('at %s shows %s, %s', async (state, power, status) => {
    const el = await bridge(
      {vehicle: {power_sensor: 'sensor.p'}},
      {'sensor.p': [state, {friendly_name: 'Plug'}]}
    );
    const shown = text(section(el, 'vehicle').querySelector('.bridge-section'));
    expect(shown).toContain(power);
    expect(shown).toContain(status);
    expect(shown).toContain('Plug');
  });

  it('prefers the name of the config', async () => {
    const el = await bridge(
      {vehicle: {power_sensor: 'sensor.p', name: 'Car'}},
      {'sensor.p': ['1', {friendly_name: 'Plug'}]}
    );
    expect(
      text(section(el, 'vehicle').querySelector('.bridge-section'))
    ).toContain('Car');
  });
});

describe('the stove', () => {
  const stove = {
    pellet_quantity: 'sensor.q',
    pellet_stock: 'counter.s',
    status: 'sensor.st',
  };
  const gauges = async (
    config: object,
    stock?: Record<string, unknown>
  ): Promise<unknown[]> => {
    const el = await bridge(
      {stove: config},
      {'sensor.q': ['0.4'], 'counter.s': ['7.9', stock], 'sensor.st': ['off']}
    );
    return [
      ...section(el, 'stove').querySelectorAll<Gauge>(
        'sf-circle-progress-bar, sf-stack-bar'
      ),
    ].map(({val, max, threshold}) => [val, max, threshold]);
  };

  it('warns under its threshold, three tenths when none is configured', async () => {
    expect(await gauges(stove, {maximum: 20})).toEqual([
      [40, undefined, 0.3],
      [7, 20, 0.3],
    ]);
    expect(await gauges({...stove, low_threshold: 0.5}, {maximum: 20})).toEqual(
      [
        [40, undefined, 0.5],
        [7, 20, 0.5],
      ]
    );
  });

  it('counts the bags against the maximum of the counter, else a hundred', async () => {
    expect((await gauges(stove, {max: 30}))[1]).toEqual([7, 30, 0.3]);
    expect((await gauges(stove))[1]).toEqual([7, 100, 0.3]);
  });
});

describe('the slider', () => {
  const row = (el: Card): HTMLInputElement =>
    section(el, 'automations').querySelector('input')!;
  const value = (el: Card): string =>
    text(section(el, 'automations').querySelector('.slider-value'));
  const open = (entry: object, state: string): Promise<Card> =>
    bridge(
      {
        automations: {
          items: [
            {entity: 'input_number.n', name: 'N', type: 'slider', ...entry},
          ],
        },
      },
      {'input_number.n': [state]}
    );
  const move = (el: Card, to: string): void => {
    row(el).value = to;
    row(el).dispatchEvent(new Event('input'));
  };

  it('runs from 0 to 100 by 1 unless told otherwise', async () => {
    const bounds = (el: Card): (string | null)[] =>
      ['min', 'max', 'step'].map((name) => row(el).getAttribute(name));
    const bare = await open({}, '10');
    expect([bounds(bare), value(bare)]).toEqual([['0', '100', '1'], '10']);
    const told = await open({min: 5, max: 50, step: 3, unit: 'min'}, '10');
    expect([bounds(told), value(told)]).toEqual([['5', '50', '3'], '10 min']);
  });

  it('shows its minimum for a state that is no number', async () => {
    expect(value(await open({}, 'soon'))).toBe('0');
    expect(value(await open({min: 5}, 'soon'))).toBe('5');
    expect(value(await open({min: 5}, 'unavailable'))).toBe('--');
  });

  it('sends the last value once, three tenths of a second after it', async () => {
    const el = await open({}, '10');
    move(el, '20');
    await vi.advanceTimersByTimeAsync(299);
    move(el, '30');
    expect(value(el)).toBe('20');
    await vi.advanceTimersByTimeAsync(299);
    expect(service).not.toHaveBeenCalled();
    expect(value(el)).toBe('30');
    await vi.advanceTimersByTimeAsync(1);
    expect(service.mock.calls).toEqual([
      ['input_number', 'set_value', {entity_id: 'input_number.n', value: 30}],
    ]);
    await settle();
    expect(toasts(el)).toEqual(['30']);
    expect(value(el)).toBe('30');
  });

  it('goes back to the state when the value is refused, and follows a new state', async () => {
    const el = await open({}, '10');
    service.mockRejectedValue(new Error('refused'));
    move(el, '20');
    await vi.advanceTimersByTimeAsync(400);
    await settle();
    expect(value(el)).toBe('10');
    service.mockResolvedValue({});
    move(el, '40');
    await vi.advanceTimersByTimeAsync(400);
    await settle();
    expect(value(el)).toBe('40');
    el.hass = hassOf({'input_number.n': ['10', {other: 1}]});
    await settle();
    expect(value(el)).toBe('40');
    el.hass = hassOf({'input_number.n': ['12']});
    await settle();
    expect(value(el)).toBe('12');
  });
});

describe('what each button says once done', () => {
  const press = async (
    config: Record<string, unknown>,
    states: States
  ): Promise<string[]> => {
    const el = await bridge(config, states);
    const said: string[] = [];
    for (const name of Object.keys(config)) {
      for (const button of section(el, name).querySelectorAll('button')) {
        service.mockClear();
        button.click();
        await settle();
        const [call] = service.mock.calls;
        said.push(
          `${call?.slice(0, 2).join('.') ?? 'nothing'}: ${toasts(el).pop()}`
        );
      }
    }
    return said;
  };
  const alerts = {
    smoke_switch: 'switch.w',
    toggles: [{entity: 'switch.t', name: 'T'}],
  };

  it.each(['on', 'off'])('the sirens and the alerts, %s', async (state) => {
    expect(
      await press({alerts}, {'switch.w': [state], 'switch.t': [state]})
    ).toMatchSnapshot();
  });

  it.each(['locked', 'unlocked', 'locking'])(
    'the access, its lock %s',
    async (state) => {
      const access = {items: [{entity: 'cover.c', name: 'C', lock: 'lock.l'}]};
      expect(
        await press({access}, {'cover.c': ['open'], 'lock.l': [state]})
      ).toMatchSnapshot();
      expect(
        vi
          .mocked(console.warn)
          .mock.calls.filter(([first]) =>
            String(first).startsWith('[sf-bridge]')
          )
      ).toEqual([]);
    }
  );

  it('the actions, with and without a name', async () => {
    const actions = {
      items: [
        {entity: 'script.a'},
        {entity: 'script.b', name: 'B', color: 'red', icon: 'mdi:b'},
      ],
    };
    expect(
      await press({actions}, {'script.a': ['off'], 'script.b': ['off']})
    ).toMatchSnapshot();
  });
});

describe('the icons and the labels nobody configured', () => {
  it.each(['open', 'closed', 'unavailable'])(
    'of an access that is %s',
    async (state) => {
      const items = [
        {entity: 'cover.c', name: 'C', lock: 'lock.code'},
        {entity: 'cover.c', name: 'D', icon: 'mdi:d', lock: 'lock.gone'},
        {entity: 'cover.c', name: 'E'},
      ];
      const el = await bridge(
        {access: {items}},
        {'cover.c': [state], 'lock.code': ['locked', {code_format: 'number'}]}
      );
      const drawing = [
        ...section(el, 'access').querySelectorAll('sf-icon, button'),
      ].map((node) =>
        (node.cloneNode() as Element).outerHTML.replace(/\s+/g, ' ')
      );
      expect(drawing).toMatchSnapshot();
    }
  );

  it('of the actions', async () => {
    const el = await bridge(
      {
        actions: {
          items: [
            {entity: 'script.a'},
            {entity: 'script.b', color: 'red', icon: 'mdi:b'},
          ],
        },
      },
      {}
    );
    const drawing = [...section(el, 'actions').querySelectorAll('button')].map(
      (button) => [
        button.getAttribute('style'),
        button.querySelector('sf-icon')!.getAttribute('icon'),
      ]
    );
    expect(drawing).toEqual([
      ['--action-color: var(--sf-primary, #00d2ff);', 'mdi:play'],
      ['--action-color: red;', 'mdi:b'],
    ]);
  });
});

describe('a section with nothing to show', () => {
  const CONFIGS: Record<string, unknown> = {
    crew: [{entity: 'person.p'}],
    alerts: {toggles: [{entity: 'switch.t', name: 'T'}]},
    access: {items: [{entity: 'cover.c', name: 'C'}]},
    automations: {items: [{entity: 'switch.t', name: 'T', type: 'toggle'}]},
    appliances: {cycles: [{entity: 'binary_sensor.y', name: 'Y'}]},
    stove: {
      pellet_quantity: 'sensor.q',
      pellet_stock: 'counter.s',
      status: 'sensor.st',
    },
    vehicle: {power_sensor: 'sensor.p'},
    actions: {items: [{entity: 'script.a'}]},
  };

  it.each(Object.keys(CONFIGS))(
    '%s, without Home Assistant, without a config, with an empty one',
    async (name) => {
      const drawings: string[] = [];
      for (const set of [
        {config: CONFIGS[name]},
        {hass: hassOf({})},
        {hass: hassOf({}), config: {items: []}},
      ]) {
        const el = Object.assign(
          document.createElement(`sf-bridge-${name}`),
          set
        );
        if (name === 'crew' && 'config' in set)
          Object.assign(el, {persons: set.config});
        document.body.appendChild(el);
        await (el as Card).updateComplete.catch((err: unknown) =>
          drawings.push(String(err))
        );
        await settle();
        drawings.push(text(el.shadowRoot!.querySelector('.bridge-section')));
      }
      expect(drawings).toMatchSnapshot();
    }
  );
});

describe('an entity that is not there', () => {
  it('is named once in the console, whatever its section', async () => {
    const config = {
      persons: [{entity: 'person.p'}],
      alerts: {
        smoke: [{entity: 'binary_sensor.s', name: 'S'}],
        smoke_switch: 'switch.w',
        toggles: [{entity: 'switch.t', name: 'T'}],
        occupancy: 'binary_sensor.o',
      },
      access: {
        items: [
          {entity: 'cover.c', name: 'C', lock: 'lock.l'},
          {entity: 'cover.here', name: 'Here'},
        ],
      },
      automations: {
        items: [
          {entity: 'automation.a', name: 'A', type: 'toggle'},
          {entity: 'input_number.n', name: 'N', type: 'slider'},
        ],
      },
      appliances: {
        cycles: [{entity: 'binary_sensor.y', name: 'Y'}],
        consumables: [{entity: 'binary_sensor.k', name: 'K', ok_when: 'off'}],
      },
      stove: {
        pellet_quantity: 'sensor.q',
        pellet_stock: 'counter.st',
        status: 'sensor.x',
      },
      vehicle: {power_sensor: 'sensor.v'},
      actions: {
        items: [{entity: 'script.z'}, {entity: 'script.here', name: 'Named'}],
      },
    };
    const el = await bridge(config, {
      'cover.here': ['open'],
      'script.here': ['off'],
    });
    el.hass = hassOf({'cover.here': ['closed'], 'script.here': ['off']});
    await settle();
    const warned = vi
      .mocked(console.warn)
      .mock.calls.filter(([first]) => String(first).startsWith('[sf-bridge]'));
    expect(warned).toMatchSnapshot();
    const buttons = [...section(el, 'actions').querySelectorAll('button')].map(
      (b) => [b.getAttribute('aria-label'), b.disabled]
    );
    expect(buttons).toEqual([
      ['z', true],
      ['Named', false],
    ]);
    expect(section(el, 'access').querySelectorAll('.lock-btn')).toHaveLength(1);
  });
});
