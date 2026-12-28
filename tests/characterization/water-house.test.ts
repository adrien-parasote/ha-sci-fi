// @vitest-environment happy-dom
/** How the water card and its editor sort the entities of a house, and how the card reads their events. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {type Card, setUpPage, settle} from './workbench-page.js';

type Raw = Record<string, unknown>;
type Entry = [
  id: string,
  state: string | undefined,
  attributes?: Raw,
  entry?: Raw,
];

const HOUSE: Entry[] = [
  ['automation.night', 'on', {friendly_name: 'Night'}],
  ['switch.pump', 'on', {friendly_name: 'Pump'}, {device_id: 'garden'}],
  ['valve.main', 'closed', {friendly_name: 'Main'}, {device_id: 'garden'}],
  [
    'sensor.flow',
    '3.5',
    {friendly_name: 'Flow', unit_of_measurement: 'L'},
    {device_id: 'garden'},
  ],
  ['number.limit', '12', {friendly_name: 'Limit'}, {device_id: 'garden'}],
  ['sensor.gone', undefined, {}, {device_id: 'garden'}],
  [
    'binary_sensor.leak',
    'on',
    {friendly_name: 'Leak', device_class: 'moisture'},
    {device_id: 'cellar', labels: []},
  ],
  [
    'select.mode',
    'eco',
    {friendly_name: 'Mode', options: ['eco', 'full']},
    {device_id: 'nameless'},
  ],
  [
    'select.unknown',
    'unknown',
    {friendly_name: 'Unknown mode', options: ['a']},
    {device_id: 'nameless'},
  ],
  [
    'select.away',
    'unavailable',
    {friendly_name: 'Away mode'},
    {device_id: 'nameless'},
  ],
  ['select.bare', 'x', {friendly_name: 'Bare mode'}, {device_id: 'nameless'}],
  ['select.gone', undefined, {}, {device_id: 'nameless'}],
  [
    'input_select.season',
    'dry',
    {friendly_name: 'Season', options: ['dry', 'wet']},
  ],
  ['switch.off', 'on', {friendly_name: 'Disabled'}, {disabled_by: 'user'}],
  ['switch.dry', 'on', {friendly_name: 'Not water'}, {labels: []}],
];
const DEVICES = {
  garden: {id: 'garden', name: 'Garden', labels: [], area_id: null},
  cellar: {id: 'cellar', name: 'Cellar', labels: ['water'], area_id: null},
  nameless: {id: 'nameless', name: null, labels: [], area_id: null},
};

let service: ReturnType<
  typeof vi.fn<
    (domain: string, service: string, data: unknown) => Promise<unknown>
  >
>;
let answers: (message: Raw) => unknown;
let asked: Raw[];

function house(entries: Entry[] = HOUSE): Raw {
  const byId = <T>(make: (entry: Entry) => T): Record<string, T> =>
    Object.fromEntries(entries.map((entry) => [entry[0], make(entry)]));
  const states = Object.fromEntries(
    entries
      .filter(([, state]) => state !== undefined)
      .map(([entity_id, state, attributes = {}]) => [
        entity_id,
        makeMockEntity({entity_id, state: state!, attributes}),
      ])
  );
  const hass = makeMockHass({
    language: 'en',
    callService: service,
    allowImpossibleStates: true,
    floors: {ground: makeMockFloor()},
    areas: {garden: makeMockArea({area_id: 'garden', floor_id: 'ground'})},
    entities: byId(([entity_id, , , entry = {}]) =>
      makeMockEntityEntry({
        entity_id,
        area_id: 'garden',
        labels: ['water'],
        ...entry,
      })
    ),
    states,
  }) as unknown as Raw;
  hass.devices = DEVICES;
  hass.callWS = async (message: Raw) => {
    asked.push(message);
    return Promise.resolve(answers(message));
  };
  return hass;
}

async function open(
  tag: string,
  config: Raw = {},
  hass = house()
): Promise<Card> {
  const el = document.createElement(tag) as Card;
  el.setConfig({type: 'custom:sci-fi-water-management', ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await settle();
  return el;
}

const text = (el: Element | null | undefined): string =>
  (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const all = (el: Element, selector: string): HTMLElement[] => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];

function rows(el: Card): unknown {
  return all(el, '.device-accordion').map((group) => [
    group.getAttribute('title'),
    ...[...group.querySelectorAll('.entity-row')].map((row) => {
      const toggle = row.querySelector<HTMLElement & {checked: boolean}>(
        'sf-toggle-switch'
      );
      const select = row.querySelector('select');
      const options = [...row.querySelectorAll('option')].map(
        (option) =>
          `${option.value}:${text(option)}${option.hasAttribute('selected') ? '*' : ''}`
      );
      return `${row.className.trim()} | ${text(row.querySelector('.entity-info'))} | ${text(row.querySelector('.entity-state'))} | ${toggle?.checked ?? '-'} | ${select?.disabled ? 'disabled ' : ''}${options.join(',')}`;
    }),
  ]);
}

beforeEach(async () => {
  await setUpPage();
  service = vi.fn(() => Promise.resolve({}));
  asked = [];
  answers = () => ({});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the water card', () => {
  it('groups the labelled entities by device, those without one last', async () => {
    expect(rows(await open('sci-fi-water-management'))).toMatchSnapshot();
  });

  it.each([
    [['valve.lone', 'switch.pump', 'valve.main']],
    [['switch.pump', 'valve.lone', 'valve.main']],
    [['switch.pump', 'valve.main', 'valve.lone']],
  ])('keeps those without a device last, met as %j', async (order) => {
    const device: Record<string, Raw> = {
      'switch.pump': {device_id: 'garden'},
      'valve.main': {device_id: 'cellar'},
    };
    const el = await open(
      'sci-fi-water-management',
      {},
      house(order.map((id): Entry => [id, 'on', {}, device[id]]))
    );
    expect(
      all(el, '.device-accordion').map((group) => group.getAttribute('title'))
    ).toEqual(['Garden', 'Cellar', 'Automations']);
  });

  it('keeps the row of an entity when the one above it leaves', async () => {
    const entries: Entry[] = [
      ['switch.a', 'on'],
      ['switch.b', 'on'],
    ];
    const el = await open('sci-fi-water-management', {}, house(entries));
    const second = all(el, '.entity-row')[1];
    el.hass = house(entries.slice(1));
    await settle();
    expect(all(el, '.entity-row')).toHaveLength(1);
    expect(all(el, '.entity-row')[0]).toBe(second);
  });

  it('switches, opens and selects through the service of each domain', async () => {
    const el = await open('sci-fi-water-management');
    for (const toggle of all(el, 'sf-toggle-switch'))
      toggle.dispatchEvent(
        new CustomEvent('sf-toggle-change', {detail: {checked: true}})
      );
    for (const select of all(el, 'select') as HTMLSelectElement[]) {
      select.value = select.options[select.options.length - 1]!.value;
      select.dispatchEvent(new Event('change'));
    }
    await settle();
    expect(service.mock.calls).toMatchSnapshot();
  });
});

describe('the events of the water card', () => {
  const NOW = new Date(2026, 5, 15, 12).getTime();
  const seconds = (ago: number): number => NOW / 1000 - ago;
  const log = (el: Card): string[] =>
    all(el, '.log-entry').map((row) => `${row.dataset.status} ${text(row)}`);
  const expand = async (el: Card): Promise<void> => {
    for (const group of all(el, '.device-accordion'))
      group.dispatchEvent(
        new CustomEvent('sf-accordion-toggle', {detail: {open: true}})
      );
    await settle();
  };
  const filter = async (el: Card, index: number): Promise<void> => {
    all(el, '.log-filter-btn')[index]!.click();
    await settle();
  };
  const PLAIN: Entry[] = [
    ['switch.pump', 'on', {friendly_name: 'Pump'}],
    ['sensor.leak', 'on', {friendly_name: 'Leak', device_class: 'moisture'}],
    ['binary_sensor.drip', 'on'],
    ['binary_sensor.door', 'on', {friendly_name: 'Door', device_class: 'door'}],
  ];

  it('reads the short rows and the long ones, and leaves out those without a state or a time', async () => {
    answers = () => ({
      'switch.pump': [
        {s: 'off', lu: seconds(60)},
        {state: 'on', last_changed: new Date(NOW - 120_000).toISOString()},
        {state: 'active', last_updated: new Date(NOW - 180_000).toISOString()},
        {s: 'unavailable', lu: seconds(240)},
        {s: 'off'},
        {lu: seconds(1)},
        {s: 4, lu: seconds(1)},
        {s: 'on', last_changed: 5},
      ],
      'sensor.leak': [
        {s: 'on', lu: seconds(30)},
        {s: 'off', lu: seconds(31)},
      ],
      'binary_sensor.drip': [{s: 'on', lu: seconds(20)}],
      'binary_sensor.door': [
        {s: 'on', lu: seconds(10)},
        {s: 'open', lu: seconds(11)},
        {s: 'problem', lu: seconds(12)},
      ],
      'sensor.other': 'not a list',
    });
    const el = await open('sci-fi-water-management', {}, house(PLAIN));
    await expand(el);
    const everything = log(el);
    await filter(el, 1);
    const alerts = log(el);
    const active = all(el, '.log-filter-btn').map((button) =>
      button.classList.contains('active')
    );
    await filter(el, 0);
    expect(log(el)).toEqual(everything);
    expect({
      everything,
      alerts,
      active,
      warned: vi
        .mocked(console.warn)
        .mock.calls.filter(([line]) => String(line).includes('SciWater')),
    }).toMatchSnapshot();
  });

  it('tells the one row it leaves out', async () => {
    answers = () => ({'switch.pump': [{s: 'on', lu: seconds(1)}, {s: 'on'}]});
    await expand(await open('sci-fi-water-management', {}, house(PLAIN)));
    expect(vi.mocked(console.warn)).toHaveBeenCalledWith(
      '[SciWater] ignored 1 history row(s) without state or time'
    );
  });

  it('is silent when every row is whole', async () => {
    answers = () => ({'switch.pump': [{s: 'on', lu: seconds(1)}]});
    await expand(await open('sci-fi-water-management', {}, house(PLAIN)));
    expect(
      vi
        .mocked(console.warn)
        .mock.calls.filter(([line]) => String(line).includes('SciWater'))
    ).toEqual([]);
  });

  it('shows fifty rows, the newest', async () => {
    answers = () => ({
      'switch.pump': Array.from({length: 60}, (_, i) => ({
        s: 'on',
        lu: seconds(60 * i),
      })),
    });
    const el = await open('sci-fi-water-management', {}, house(PLAIN));
    await expand(el);
    const shown = log(el);
    expect([shown.length, shown[0], shown[49]]).toEqual([
      50,
      expect.stringContaining('12:00'),
      expect.stringContaining('11:11'),
    ]);
  });

  it('reads the logbook the same way when the history fails', async () => {
    const event = (more: Raw): Raw => ({
      entity_id: 'switch.pump',
      state: 'on',
      when: new Date(NOW - 1000).toISOString(),
      ...more,
    });
    answers = ({type}) => {
      if (type !== 'logbook/get_events') throw new Error('no recorder');
      return [
        event({name: 'Named'}),
        event({}),
        event({entity_id: 'binary_sensor.drip'}),
        event({entity_id: 'sensor.leak'}),
        event({
          entity_id: 'binary_sensor.drip',
          device_class: 'moisture',
          name: 'Wet',
        }),
        event({state: undefined}),
        event({state: ''}),
        event({when: ''}),
        event({when: undefined}),
        event({entity_id: undefined}),
        null,
      ];
    };
    const el = await open('sci-fi-water-management', {}, house(PLAIN));
    await expand(el);
    const questions = asked.map(({start_time, ...question}) => ({
      ...question,
      days: (NOW - new Date(String(start_time)).getTime()) / 86_400_000,
    }));
    expect({
      log: log(el),
      questions,
      warned: vi
        .mocked(console.warn)
        .mock.calls.filter(([line]) => String(line).includes('ignored')),
    }).toMatchSnapshot();
    answers = ({type}) => {
      if (type !== 'logbook/get_events') throw new Error('no recorder');
      return 'not a list';
    };
    all(el, '.floor-sync-btn')[0]!.click();
    await settle();
    expect(log(el)).toEqual([]);
    expect(text(all(el, '.empty-log')[0])).toBe('No events recorded.');
  });
});

describe('the water editor', () => {
  const people = (el: Card): string[] =>
    all(el, 'sf-editor-accordion').flatMap((group) => [
      `${group.getAttribute('title')} ${group.getAttribute('icon')}`,
      ...[...group.querySelectorAll('.people-row')].map(
        (row) =>
          `  ${text(row)} ${row.querySelector('sf-button')!.getAttribute('label')}`
      ),
    ]);

  it('lists the labelled entities by device, in the order of their names', async () => {
    const el = await open('sci-fi-water-management-editor', {
      ignored_entities: ['switch.pump'],
    });
    expect(people(el)).toMatchSnapshot();
    expect(asked).toMatchSnapshot();
  });

  it('hides an entity and shows it again', async () => {
    for (const ignored of [undefined, ['switch.pump', 'x.y']]) {
      const el = await open('sci-fi-water-management-editor', {
        ignored_entities: ignored,
      });
      const sent: unknown[] = [];
      el.addEventListener('config-changed', (event) =>
        sent.push(
          (event as CustomEvent<{config: Raw}>).detail.config.ignored_entities
        )
      );
      const button = all(el, 'sf-button').find((candidate) =>
        /Pump$/.test(candidate.getAttribute('label')!)
      )!;
      button.dispatchEvent(new CustomEvent('button-click'));
      expect(sent).toMatchSnapshot();
    }
  });

  it('draws nothing before Home Assistant arrives', async () => {
    const el = await open(
      'sci-fi-water-management-editor',
      {},
      undefined as never
    );
    el.hass = undefined;
    await settle();
    expect(all(el, '.card-config')).toEqual([]);
  });

  it('takes a registry of one device and one entity', async () => {
    answers = ({type}) =>
      type === 'config/device_registry/list'
        ? [{id: 'garden', name: 'Yard'}]
        : [{entity_id: 'valve.main', device_id: 'garden', labels: ['water']}];
    expect(
      people(await open('sci-fi-water-management-editor'))
    ).toMatchSnapshot();
  });

  it('reads the label of the only device of the registry', async () => {
    answers = ({type}) =>
      type === 'config/device_registry/list'
        ? [{id: 'garden', name: 'Yard', labels: ['water']}]
        : [{entity_id: 'valve.main', device_id: 'garden', labels: []}];
    expect(people(await open('sci-fi-water-management-editor'))).toHaveLength(
      2
    );
  });

  it('takes the registries Home Assistant answers with, before those of hass', async () => {
    answers = ({type}) =>
      type === 'config/device_registry/list'
        ? [
            {id: 'garden', name: 'Yard', labels: []},
            {id: 'loft', name: '', labels: ['wet']},
          ]
        : [
            {entity_id: 'switch.zeta', device_id: 'loft', labels: []},
            {entity_id: 'switch.alpha', device_id: 'loft'},
            {entity_id: 'valve.main', device_id: 'garden', labels: ['wet']},
            {entity_id: 'valve.lone', labels: ['wet']},
            {entity_id: 'valve.lost', device_id: 'nowhere', labels: ['wet']},
            {entity_id: 'valve.stray', device_id: 'nowhere', labels: []},
            {entity_id: 'valve.other', device_id: 'garden', labels: ['water']},
          ];
    expect(
      people(
        await open('sci-fi-water-management-editor', {filter_label: 'wet'})
      )
    ).toMatchSnapshot();
  });

  it('keeps those of hass when the call fails, and says so', async () => {
    const lost = new Error('no registry');
    answers = () => {
      throw lost;
    };
    const el = await open('sci-fi-water-management-editor');
    expect(people(el).length).toBeGreaterThan(5);
    expect(vi.mocked(console.warn).mock.calls).toContainEqual([
      'Sci-Fi Water: Failed to fetch HA registry',
      lost,
    ]);
  });
});
