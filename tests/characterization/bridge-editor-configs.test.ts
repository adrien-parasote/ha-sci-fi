// @vitest-environment happy-dom
/**
 * The bridge editor to the key: its page, and the exact config each field and button writes, a key left
 * at `undefined` and the order of the keys included. Then what lasts from one gesture to the next.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {sciFiEditorCommonStyles} from '../../src/styles/editor-common.js';
import {flattenStyles} from '../styles/css-equivalence.js';
import {
  type Config,
  FIELDS,
  controls,
  fill,
  open,
  sentWhile,
} from './editor-page.js';
import {type Card, cards, setUpPage, settle, text} from './workbench-page.js';

const [, bridge] = cards.find(([id]) => id === 'bridge')!;
const TYPE = 'custom:sci-fi-bridge';
const RUNNING_STATES = 'Running states (comma-separated)';

/** Every section with every field the editor offers, two entries a list, and keys it knows nothing of. */
const FULL: Config = {
  type: TYPE,
  title: 'Deck',
  persons: [{entity: 'person.two', nickname: 'Second'}, {entity: 'person.one'}],
  alerts: {
    icon: 'mdi:bell',
    smoke: [
      {entity: 'binary_sensor.s1', name: 'Hall', icon: 'mdi:fire', extra: 1},
      {entity: 'binary_sensor.s2', name: 'Attic', icon: 'mdi:smoke'},
    ],
    smoke_switch: 'switch.siren',
    toggles: [
      {entity: 'switch.t1', name: 'Alarm', icon: 'mdi:alarm', extra: 1},
      {entity: 'automation.t2', name: 'Night', icon: 'mdi:moon-full'},
    ],
    occupancy: 'binary_sensor.home',
    extra: 1,
  },
  access: {
    icon: 'mdi:gate',
    items: [
      {
        entity: 'cover.gate',
        name: 'Gate',
        icon: 'mdi:gate',
        lock: 'lock.gate',
        extra: 1,
      },
      {
        entity: 'cover.garage',
        name: 'Garage',
        icon: 'mdi:garage',
        lock: 'lock.garage',
      },
    ],
    extra: 1,
  },
  automations: {
    icon: 'mdi:cog',
    items: [
      {
        entity: 'input_number.a',
        name: 'Level',
        type: 'slider',
        icon: 'mdi:tune',
        min: 5,
        max: 50,
        step: 3,
        unit: 'min',
        extra: 1,
      },
      {entity: 'switch.b', name: 'Fan', type: 'toggle', icon: 'mdi:fan'},
    ],
    extra: 1,
  },
  appliances: {
    icon: 'mdi:power-plug',
    cycles: [
      {
        entity: 'sensor.washer',
        name: 'Washer',
        icon: 'mdi:washing-machine',
        running_states: ['wash', 'rinse'],
        extra: 1,
      },
      {entity: 'binary_sensor.dryer', name: 'Dryer', icon: 'mdi:tumble-dryer'},
    ],
    consumables: [
      {entity: 'binary_sensor.salt', name: 'Salt', ok_when: 'off', extra: 1},
      {entity: 'binary_sensor.soap', name: 'Soap', ok_when: 'on'},
    ],
    extra: 1,
  },
  stove: {
    icon: 'mdi:fire',
    pellet_quantity: 'sensor.quantity',
    pellet_stock: 'counter.bags',
    status: 'binary_sensor.stove',
    low_threshold: 0.2,
    extra: 1,
  },
  vehicle: {
    icon: 'mdi:car',
    power_sensor: 'sensor.power',
    name: 'Speeder',
    extra: 1,
  },
  actions: {
    icon: 'mdi:play',
    items: [
      {
        entity: 'script.one',
        name: 'First',
        icon: 'mdi:play',
        color: 'red',
        extra: 1,
      },
      {entity: 'input_button.two', name: 'Second', icon: 'mdi:stop'},
    ],
    extra: 1,
  },
};

/** One entry a list, none of them with a field filled. */
const BLANK_ENTRIES: Config = {
  type: TYPE,
  persons: [],
  alerts: {smoke: [{}], toggles: [{}]},
  access: {items: [{}]},
  automations: {items: [{}, {type: 'slider'}]},
  appliances: {cycles: [{}, {entity: 'sensor.a'}], consumables: [{}]},
  stove: {},
  vehicle: {},
  actions: {items: [{}]},
};

/** Every section there, and nothing in any. */
const EMPTY_SECTIONS: Config = {
  type: TYPE,
  persons: [],
  alerts: {},
  access: {},
  automations: {},
  appliances: {},
  stove: {},
  vehicle: {},
  actions: {},
};

/** Every section, each of its lists made of its first entry `entries` times. */
const withEntries = (entries: number): Config =>
  Object.fromEntries(
    Object.entries(FULL).map(([key, section]) => [
      key,
      typeof section !== 'object' || Array.isArray(section)
        ? section
        : Object.fromEntries(
            Object.entries(section as Config).map(([name, held]) => [
              name,
              Array.isArray(held) ? Array(entries).fill(held[0]) : held,
            ])
          ),
    ])
  );

const DOMAINS = [
  'automation',
  'binary_sensor',
  'counter',
  'cover',
  'input_boolean',
  'input_button',
  'input_number',
  'light',
  'lock',
  'number',
  'person',
  'script',
  'sensor',
  'switch',
];

/** Two entities a domain, and one whose name starts like a domain without being of it. */
const STATES = Object.fromEntries(
  [
    ...DOMAINS.flatMap((domain) => [`${domain}.two`, `${domain}.one`]),
    'sensors.other',
  ].map((entity_id) => [
    entity_id,
    {
      entity_id,
      state: 'on',
      attributes:
        entity_id === 'person.one'
          ? {friendly_name: 'Ada', entity_picture: '/ada.png'}
          : {},
    },
  ])
);

/** JSON, with the keys left at `undefined` and the numbers that are not one. */
function exact(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(exact).join(', ')}]`;
  if (typeof value === 'object' && value !== null)
    return `{${Object.entries(value)
      .map(([key, inner]) => `${key}: ${exact(inner)}`)
      .join(', ')}}`;
  return typeof value === 'number'
    ? String(value)
    : (JSON.stringify(value) ?? 'undefined');
}

/** `path: what it holds now` for each place that changed, or the whole object once its keys did. */
function changes(before: unknown, after: unknown, path = 'config'): string[] {
  if (exact(before) === exact(after)) return [];
  const isObject = (value: unknown): value is Config =>
    typeof value === 'object' && value !== null;
  if (
    path !== 'config' &&
    (!isObject(before) ||
      !isObject(after) ||
      exact(Object.keys(before)) !== exact(Object.keys(after)))
  )
    return [`${path}: ${exact(after)}`];
  const [a, b] = [before as Config, after as Config];
  const [had, has] = [Object.keys(a), Object.keys(b)];
  const order =
    exact(had) === exact(has) ? [] : [`${path} keys: ${has.join(', ')}`];
  return [
    ...order,
    ...has.flatMap((key) => changes(a[key], b[key], `${path}.${key}`)),
  ];
}

function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null)
    Object.values(Object.freeze(value)).forEach(frozen);
  return value;
}

/** The editor on a config nobody may write in, among the entities of `STATES`. */
async function edit(config: Config): Promise<Card> {
  const editor = await open(bridge, config, []);
  editor.hass = {...(editor.hass as object), states: STATES};
  editor.setConfig(frozen(structuredClone(config)));
  await settle();
  return editor;
}

/** What the editor puts on the page: its tags, their attributes and texts, and what it hands to its fields. */
function page(node: Node, depth = 0): string[] {
  const pad = '  '.repeat(depth);
  if (node.nodeType === Node.TEXT_NODE)
    return text(node) === '' ? [] : [`${pad}"${text(node)}"`];
  if (!(node instanceof Element) || node.localName === 'style') return [];
  const field = node as Element & Config;
  const attributes = [...node.attributes].map(({name, value}) =>
    value === '' ? name : `${name}="${value}"`
  );
  const held = node.matches(FIELDS)
    ? ['label', 'value'].map((name) => `.${name}=${exact(field[name])}`)
    : [];
  const items =
    node.matches('sf-editor-dropdown, sf-editor-dropdown-entity') &&
    Array.isArray(field.items)
      ? [
          `.items=${field.items.map((item: string | {entity_id: string}) => (typeof item === 'string' ? item : item.entity_id)).join(' ')}`,
        ]
      : [];
  return [
    `${pad}<${[node.localName, ...attributes, ...held, ...items].join(' ')}>`,
    ...[...node.childNodes].flatMap((child) => page(child, depth + 1)),
  ];
}
const pageOf = (editor: Card): string =>
  [...editor.shadowRoot!.childNodes].flatMap((node) => page(node)).join('\n');

const BUTTONS = 'button, sf-button';
function press(button: Element): void {
  if (button.localName === 'button') (button as HTMLElement).click();
  else button.dispatchEvent(new CustomEvent('button-click'));
}

/** The words that tell a control from the others: its section, its own label. */
function nameOf(control: Element): string {
  const section = control.closest('sf-editor-accordion')!.getAttribute('title');
  const label =
    (control as Element & Config).label ?? control.getAttribute('label');
  return `${section} / ${typeof label === 'string' ? label : text(control)}`;
}

const valuesFor = (field: Element): string[] => {
  if (field.localName === 'sf-editor-dropdown-entity')
    return ['sensor.new', 'light.new', ''];
  return field.getAttribute('type') === 'number'
    ? ['7.5', '0', '']
    : ['new', ''];
};

/** Each field given each value, then each button pressed, always from `config`: one line a gesture. */
async function everyGesture(config: Config): Promise<string> {
  const editor = await edit(config);
  const lines: string[] = [];
  const play = async (what: string, act: () => void): Promise<void> => {
    const sent = await sentWhile(editor, act);
    expect(sent, `${what}: one event`).toHaveLength(1);
    lines.push(
      `${what} => ${changes(config, sent[0]).join(' ; ') || 'the same config'}`
    );
    editor.setConfig(frozen(structuredClone(config)));
    await settle();
  };
  for (const i of controls(editor, FIELDS).keys()) {
    const field = (): ReturnType<typeof controls>[number] =>
      controls(editor, FIELDS)[i]!;
    for (const value of valuesFor(field()))
      await play(`${nameOf(field())} <- ${exact(value)}`, () =>
        fill(field(), value)
      );
  }
  for (const i of controls(editor, BUTTONS).keys()) {
    const button = (): Element => controls(editor, BUTTONS)[i]!;
    await play(nameOf(button()), () => press(button()));
  }
  return lines.join('\n');
}

const fieldsNamed = (
  editor: Card,
  label: string
): ReturnType<typeof controls> =>
  controls(editor, FIELDS).filter((field) => field.label === label);
const configOf = (editor: Card): any => (editor as unknown as Config).config;
async function type(field: Element, value: string): Promise<void> {
  fill(field as Parameters<typeof fill>[0], value);
  await settle();
}
async function pressNamed(
  editor: Card,
  words: string,
  index = 0
): Promise<void> {
  press(
    controls(editor, BUTTONS).filter((button) => nameOf(button) === words)[
      index
    ]!
  );
  await settle();
}

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the bridge editor, to the key', () => {
  it.each([
    ['every field filled', FULL],
    ['entries without a field', BLANK_ENTRIES],
    ['sections without a key', EMPTY_SECTIONS],
    ['no section', {type: TYPE}],
  ])('page and configs written: %s', async (_name, config) => {
    expect(pageOf(await edit(config))).toMatchSnapshot('page');
    expect(await everyGesture(config)).toMatchSnapshot('configs');
  });

  it('sends its configs out of its shadow root, and shows the new one at once', async () => {
    const editor = await edit({type: TYPE});
    const events: CustomEvent[] = [];
    document.body.addEventListener(
      'config-changed',
      (event) => void events.push(event as CustomEvent),
      {once: true}
    );
    await pressNamed(editor, 'Alerts / ▶ Enable section');
    expect(events).toHaveLength(1);
    expect([events[0]!.bubbles, events[0]!.composed]).toEqual([true, true]);
    expect(events[0]!.detail).toEqual({config: {type: TYPE, alerts: {}}});
    expect(fieldsNamed(editor, 'Siren switch (optional)')).toHaveLength(1);
  });

  it('builds each gesture on the one before', async () => {
    const editor = await edit({type: TYPE});
    for (const words of [
      'Alerts / ▶ Enable section',
      'Alerts / + Smoke',
      'Alerts / + Smoke',
      'Alerts / + Toggle',
      'Access / ▶ Enable section',
      'Access / + Access',
      'Automations / ▶ Enable section',
      'Automations / + Automations',
      'Appliances / ▶ Enable section',
      'Appliances / + Appliance',
      'Appliances / + Consumable',
      'Actions / ▶ Enable section',
      'Actions / + Action',
      'Crew / ▶ Enable section',
      'Crew / Show Ada',
      'Crew / Show person.two',
      'Crew / Hide Ada',
    ])
      await pressNamed(editor, words);
    await type(fieldsNamed(editor, 'Name')[1]!, 'Attic');
    await pressNamed(editor, 'Alerts / ✕ Remove');
    expect(exact(configOf(editor))).toMatchSnapshot();
    expect(pageOf(editor)).toMatchSnapshot('page');
  });

  it('leaves the key of an emptied field out of the next config', async () => {
    const editor = await edit(FULL);
    const nameKey = (): boolean => 'name' in configOf(editor).actions.items[0];
    expect(nameKey()).toBe(true);
    await type(fieldsNamed(editor, 'Name').slice(-2)[0]!, '');
    expect(configOf(editor).actions.items[0].name).toBeUndefined();
    await type(fieldsNamed(editor, 'Color (opt.)').slice(-2)[0]!, 'blue');
    expect(configOf(editor).actions.items[0].color).toBe('blue');
    expect(nameKey()).toBe(false);
  });

  it('goes through the entities of the house as often for ten entries a list as for one', async () => {
    const perRender = async (entries: number): Promise<number> => {
      const editor = await edit(withEntries(entries));
      expect(fieldsNamed(editor, RUNNING_STATES)).toHaveLength(entries);
      let passes = 0;
      const states = new Proxy(STATES, {
        ownKeys: (target) => {
          passes += 1;
          return Reflect.ownKeys(target);
        },
      });
      editor.hass = {...(editor.hass as object), states};
      await settle();
      return passes;
    };
    const forOne = await perRender(1);
    expect(forOne).toBeGreaterThan(0);
    expect(await perRender(10)).toBe(forOne);
  });

  it('shows the default icon of a section again once its own is emptied', async () => {
    const editor = await edit(FULL);
    const icons = (): unknown[] =>
      fieldsNamed(editor, 'Section icon').map(({value, required}) => [
        value,
        required,
      ]);
    const own = icons();
    for (const i of own.keys()) {
      const field = fieldsNamed(editor, 'Section icon')[i]!;
      field.value = '';
      await type(field, '');
    }
    expect([own, icons()]).toMatchSnapshot();
  });

  it('puts back the default icon the field emptied by itself', async () => {
    const editor = await edit({type: TYPE, stove: {icon: 'sci:stove'}});
    const [field] = fieldsNamed(editor, 'Section icon');
    field!.value = '';
    await type(field!, '');
    expect(field!.value).toBe('sci:stove');
    expect(exact(configOf(editor))).toBe(`{type: "${TYPE}", stove: {}}`);
  });

  it('follows the entities of the house, and opens without any', async () => {
    const editor = await edit(FULL);
    const offered = (): number[] =>
      controls(editor, 'sf-editor-dropdown-entity').map(
        ({items}) => (items as unknown[]).length
      );
    const persons = (): number => controls(editor, 'sf-button[label]').length;
    expect(Math.min(...offered())).toBeGreaterThan(1);
    expect(persons()).toBe(2);
    for (const hass of [{states: {}}, {}, undefined]) {
      editor.hass = {...(editor.hass as object), states: STATES};
      await settle();
      editor.hass = hass;
      await settle();
      expect(controls(editor, 'sf-editor-accordion')).toHaveLength(8);
      expect(new Set(offered())).toEqual(new Set([0]));
      expect(persons()).toBe(0);
    }
  });

  it('follows the language', async () => {
    const editor = await edit(FULL);
    await setLocale('fr');
    await settle();
    expect(
      controls(editor, `${FIELDS}, ${BUTTONS}, .sub-title`).map(nameOf)
    ).toMatchSnapshot();
  });

  it('keeps its styles, after those the editors share', () => {
    const {styles} = customElements.get(
      `${bridge.tag}-editor`
    ) as unknown as Config;
    const css = flattenStyles(styles);
    const shared = sciFiEditorCommonStyles.cssText;
    expect(css.startsWith(shared)).toBe(true);
    const own = css
      .slice(shared.length)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
    expect(own.join('\n')).toMatchSnapshot();
  });
});

describe('the running states being typed', () => {
  const cycles = (...entries: Config[]): Config => ({
    type: TYPE,
    appliances: {cycles: entries},
  });
  const sensor = (name: string, running_states?: unknown): Config => ({
    entity: `sensor.${name}`,
    name,
    icon: 'mdi:x',
    ...(running_states === undefined ? {} : {running_states}),
  });
  const typed = (editor: Card): unknown[] =>
    fieldsNamed(editor, RUNNING_STATES).map(({value}) => value);
  const stored = (editor: Card): unknown[] =>
    configOf(editor).appliances.cycles.map((cycle: Config) =>
      'running_states' in cycle ? cycle.running_states : 'no key'
    );
  const leave = async (editor: Card, index: number): Promise<void> => {
    fieldsNamed(editor, RUNNING_STATES)[index]!.dispatchEvent(
      new FocusEvent('focusout', {bubbles: true, composed: true})
    );
    await settle();
  };

  it('stay as typed until the field is left, the config holding the list', async () => {
    const editor = await edit(cycles(sensor('a'), sensor('b', ['kept'])));
    for (const words of ['wash', 'wash,', 'wash, ', 'wash, rinse, ']) {
      await type(fieldsNamed(editor, RUNNING_STATES)[0]!, words);
      expect(typed(editor)).toEqual([words, 'kept']);
    }
    expect(stored(editor)).toEqual([['wash', 'rinse'], ['kept']]);
    const sent = await sentWhile(editor, () => void leave(editor, 0));
    expect(sent).toEqual([]);
    expect(typed(editor)).toEqual(['wash, rinse', 'kept']);
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, ' , ');
    expect(typed(editor)).toEqual([' , ', 'kept']);
    expect(stored(editor)).toEqual(['no key', ['kept']]);
    await leave(editor, 0);
    expect(typed(editor)).toEqual(['', 'kept']);
  });

  it('are each their own: leaving one field keeps what is typed in the other', async () => {
    const editor = await edit(cycles(sensor('a'), sensor('b')));
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    await type(fieldsNamed(editor, RUNNING_STATES)[1]!, 'b,');
    await leave(editor, 1);
    expect(typed(editor)).toEqual(['a,', 'b']);
  });

  it('stay through a change made elsewhere, and through the config coming back', async () => {
    const editor = await edit(cycles(sensor('a')));
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    await type(fieldsNamed(editor, 'Name')[0]!, 'Renamed');
    await type(fieldsNamed(editor, 'Entity id')[0]!, 'sensor.c');
    editor.setConfig(configOf(editor));
    editor.hass = {...(editor.hass as object)};
    await settle();
    expect(typed(editor)).toEqual(['a,']);
  });

  it('give way to a config from outside', async () => {
    const editor = await edit(cycles(sensor('a')));
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    editor.setConfig(structuredClone(configOf(editor)));
    await settle();
    expect(typed(editor)).toEqual(['a']);
  });

  it('give way when a cycle comes or goes', async () => {
    const editor = await edit(cycles(sensor('a'), sensor('b', ['kept'])));
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    await pressNamed(editor, 'Appliances / + Appliance');
    expect(typed(editor)).toEqual(['a', 'kept']);
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    await pressNamed(editor, 'Appliances / ✕ Remove');
    expect(typed(editor)).toEqual(['kept']);
  });

  it('go with the sensor: the key leaves, and nothing comes back with the next one', async () => {
    const editor = await edit(
      cycles(sensor('a', ['x']), sensor('b', ['kept']))
    );
    await type(fieldsNamed(editor, RUNNING_STATES)[0]!, 'a,');
    await type(fieldsNamed(editor, RUNNING_STATES)[1]!, 'b,');
    await type(fieldsNamed(editor, 'Entity id')[0]!, 'binary_sensor.a');
    expect(typed(editor)).toEqual(['b,']);
    expect(stored(editor)).toEqual(['no key', ['b']]);
    await type(fieldsNamed(editor, 'Entity id')[0]!, 'sensor.a');
    expect(typed(editor)).toEqual(['', 'b,']);
  });

  it.each([
    ['a text', 'Running', 'Running'],
    ['a number', 5, ''],
    ['an empty list', [], ''],
  ])('show %s written by hand', async (_name, written, words) => {
    expect(typed(await edit(cycles(sensor('a', written))))).toEqual([words]);
  });
});
