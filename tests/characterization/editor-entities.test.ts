// @vitest-environment happy-dom
/**
 * The entities the card editors offer in their pickers: which ones, in which order, under which name and
 * icon, and what becomes of the list when Home Assistant hands over another state.
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {type Config, controls} from './editor-page.js';
import {type Card, setUpPage, settle} from './workbench-page.js';

interface Offered {
  entity_id: string;
  attributes: {friendly_name?: string; icon?: string};
}
type Attributes = Record<string, unknown>;
type House = [entity_id: string, attributes: Attributes][];

/** One picker of an editor: where it is, what it lists, and the icon it gives an entity without one. */
interface Picker {
  readonly tag: string;
  readonly config: Config;
  readonly field: string;
  readonly domain: string;
  readonly icon?: string;
}

const HEXA_TILES = {
  weather: {activate: true, weather_entity: ''},
  tiles: [{standalone: false, entity_kind: 'light'}],
};
const PLUGS = {devices: [{device_id: '', entity_id: ''}]};
const PICKERS: Picker[] = [
  {
    tag: 'sci-fi-climates',
    config: {},
    field: 'entities_to_exclude',
    domain: 'climate',
  },
  {
    tag: 'sci-fi-plugs',
    config: PLUGS,
    field: 'entity_id',
    domain: 'switch',
    icon: 'mdi:power-plug',
  },
  {
    tag: 'sci-fi-plugs',
    config: PLUGS,
    field: 'power_sensor',
    domain: 'sensor',
    icon: 'mdi:flash',
  },
  {
    tag: 'sci-fi-plugs',
    config: PLUGS,
    field: 'energy_sensor',
    domain: 'sensor',
    icon: 'mdi:flash',
  },
  {
    tag: 'sci-fi-stove',
    config: {},
    field: 'entity',
    domain: 'climate',
    icon: 'mdi:fireplace',
  },
  {
    tag: 'sci-fi-vacuum',
    config: {vacuums: [{entity: ''}]},
    field: 'entity',
    domain: 'vacuum',
    icon: 'mdi:robot-vacuum',
  },
  {
    tag: 'sci-fi-weather',
    config: {},
    field: 'weather_entity',
    domain: 'weather',
  },
  {
    tag: 'sci-fi-hexa-tiles',
    config: HEXA_TILES,
    field: 'weather_entity',
    domain: 'weather',
  },
  {
    tag: 'sci-fi-hexa-tiles',
    config: HEXA_TILES,
    field: 'entities_to_exclude',
    domain: 'light',
  },
  {
    tag: 'sci-fi-tv',
    config: {},
    field: 'entity',
    domain: 'media_player',
    icon: 'mdi:television',
  },
  {
    tag: 'sci-fi-tv',
    config: {},
    field: 'volume_entity',
    domain: 'media_player',
    icon: 'mdi:television',
  },
  {
    tag: 'sci-fi-tv',
    config: {},
    field: 'app_entity',
    domain: 'media_player',
    icon: 'mdi:television',
  },
  {
    tag: 'sci-fi-tv',
    config: {},
    field: 'remote_entity',
    domain: 'remote',
    icon: 'mdi:remote',
  },
];
const named = PICKERS.map(
  (picker) => [`${picker.tag} ${picker.field}`, picker] as const
);

const DOMAINS = [...new Set(PICKERS.map(({domain}) => domain))];

/** In each domain, met in turn: an entity with all its attributes, then others that lack some. */
const HOUSE: House = [
  ['zeta', {friendly_name: 'Zeta', icon: 'mdi:own', unit: 'left out'}],
  ['alpha', {friendly_name: 'Alpha'}],
  ['nameless', {}],
  ['emptied', {friendly_name: '', icon: ''}],
].flatMap(([name, attributes]) =>
  DOMAINS.flatMap((domain): House => [
    [`${domain}.${name as string}`, attributes as Attributes],
    [`${domain}_like.${name as string}`, attributes as Attributes],
  ])
);

const hassOf = (house: House): unknown =>
  makeMockHass({
    language: 'en',
    allowImpossibleStates: true,
    entities: {},
    states: Object.fromEntries(
      house.map(([entity_id, attributes]) => [
        entity_id,
        makeMockEntity({entity_id, state: 'on', attributes}),
      ])
    ),
  });

async function open({tag, config}: Picker, house: House): Promise<Card> {
  const editor = document.createElement(`${tag}-editor`) as Card;
  editor.setConfig({type: `custom:${tag}`, ...config});
  editor.hass = hassOf(house);
  document.body.appendChild(editor);
  await settle();
  return editor;
}

const offered = (editor: Card, {field}: Picker): Offered[] => {
  const [picker] = controls(
    editor,
    `sf-editor-dropdown-entity[element-id=${field}], sf-editor-multi-entity[element-id=${field}]`
  );
  return picker!.items as Offered[];
};
const ids = (editor: Card, picker: Picker): string[] =>
  offered(editor, picker).map(({entity_id}) => entity_id);

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the entities an editor offers', () => {
  it.each(named)(
    '%s: those of its domain, as Home Assistant orders them',
    async (_name, picker) => {
      const {domain, icon} = picker;
      expect(offered(await open(picker, HOUSE), picker)).toEqual([
        {
          entity_id: `${domain}.zeta`,
          attributes: {friendly_name: 'Zeta', icon: 'mdi:own'},
        },
        {
          entity_id: `${domain}.alpha`,
          attributes: {friendly_name: 'Alpha', icon},
        },
        {
          entity_id: `${domain}.nameless`,
          attributes: {friendly_name: undefined, icon},
        },
        {
          entity_id: `${domain}.emptied`,
          attributes: {friendly_name: '', icon: ''},
        },
      ]);
    }
  );

  it.each(named)('%s: none in a house without any', async (_name, picker) => {
    const others = HOUSE.filter(([id]) => !id.startsWith(`${picker.domain}.`));
    expect(offered(await open(picker, others), picker)).toEqual([]);
  });

  it('hexa-tiles, for one entity: those of every domain, domain by domain', async () => {
    const picker = {
      ...PICKERS.find(({tag}) => tag === 'sci-fi-hexa-tiles')!,
      config: {tiles: [{standalone: true, entity: ''}]},
      field: 'entity',
    };
    const editor = await open(picker, [
      ['switch.b', {friendly_name: 'B', icon: 'mdi:own'}],
      ['light.a', {friendly_name: 'A'}],
      ['switch.a', {}],
    ]);
    expect(offered(editor, picker)).toEqual([
      {
        entity_id: 'switch.b',
        attributes: {friendly_name: 'B', icon: 'mdi:own'},
      },
      {
        entity_id: 'switch.a',
        attributes: {friendly_name: undefined, icon: undefined},
      },
      {
        entity_id: 'light.a',
        attributes: {friendly_name: 'A', icon: undefined},
      },
    ]);
  });

  it('hexa-tiles, for a whole domain: the domains of the house, sorted', async () => {
    const picker = PICKERS.find(({tag}) => tag === 'sci-fi-hexa-tiles')!;
    const editor = await open(picker, [
      ['switch.b', {}],
      ['light.a', {}],
      ['switch.a', {}],
    ]);
    const [kinds] = controls(
      editor,
      'sf-editor-dropdown[element-id=entity_kind]'
    );
    expect(kinds!.items).toEqual(['light', 'switch']);
  });

  it('tv: an entity Home Assistant hands over without attributes', async () => {
    for (const picker of PICKERS.filter(({tag}) => tag === 'sci-fi-tv')) {
      const bare: House = [[`${picker.domain}.bare`, undefined as never]];
      expect(offered(await open(picker, bare), picker)).toEqual([
        {
          entity_id: `${picker.domain}.bare`,
          attributes: {friendly_name: undefined, icon: picker.icon},
        },
      ]);
    }
  });
});

describe('the list when Home Assistant hands over another state', () => {
  const only = (domain: string, name: string): House => [
    [`${domain}.${name}`, {friendly_name: name}],
  ];
  const follows = ({tag}: Picker): boolean => tag === 'sci-fi-stove';

  it.each(named)(
    '%s: read again at each state by the stove alone, once by the others',
    async (_name, picker) => {
      const {domain} = picker;
      const editor = await open(picker, HOUSE);
      const first = ids(editor, picker);
      editor.hass = hassOf(only(domain, 'late'));
      await settle();
      expect(ids(editor, picker)).toEqual(
        follows(picker) ? [`${domain}.late`] : first
      );
    }
  );

  it.each(named)(
    '%s: a list of one entity counts as read',
    async (_name, picker) => {
      const {domain} = picker;
      const each = (name: string): House =>
        DOMAINS.flatMap((known) => only(known, name));
      const editor = await open(picker, each('one'));
      editor.hass = hassOf(each('late'));
      await settle();
      expect(ids(editor, picker)).toEqual([
        `${domain}.${follows(picker) ? 'late' : 'one'}`,
      ]);
    }
  );

  it.each(named)(
    '%s: read again after an empty house',
    async (_name, picker) => {
      const {domain} = picker;
      const editor = await open(picker, []);
      expect(ids(editor, picker)).toEqual([]);
      editor.hass = hassOf(only(domain, 'late'));
      await settle();
      expect(ids(editor, picker)).toEqual([`${domain}.late`]);
    }
  );

  it.each([
    ['sci-fi-plugs', 'power_sensor', 'switch'],
    ['sci-fi-tv', 'remote_entity', 'media_player'],
  ])(
    '%s %s: read again until the house holds a %s',
    async (tag, field, first) => {
      const picker = PICKERS.find(
        (candidate) => candidate.tag === tag && candidate.field === field
      )!;
      const {domain} = picker;
      const editor = await open(picker, only(domain, 'one'));
      editor.hass = hassOf(only(domain, 'two'));
      await settle();
      expect(ids(editor, picker)).toEqual([`${domain}.two`]);
      editor.hass = hassOf([...only(domain, 'three'), ...only(first, 'here')]);
      await settle();
      editor.hass = hassOf(only(domain, 'four'));
      await settle();
      expect(ids(editor, picker)).toEqual([`${domain}.three`]);
    }
  );

  it('hexa-tiles weather_entity: read once the house holds any entity', async () => {
    const picker = PICKERS.find(
      ({tag, field}) =>
        tag === 'sci-fi-hexa-tiles' && field === 'weather_entity'
    )!;
    const editor = await open(picker, only('light', 'one'));
    editor.hass = hassOf(only('weather', 'late'));
    await settle();
    expect(ids(editor, picker)).toEqual([]);
  });

  it('stove: none before Home Assistant hands over a state', async () => {
    const picker = PICKERS.find(({tag}) => tag === 'sci-fi-stove')!;
    const editor = document.createElement('sci-fi-stove-editor') as Card;
    editor.setConfig({type: 'custom:sci-fi-stove'});
    document.body.appendChild(editor);
    await settle();
    expect(offered(editor, picker)).toEqual([]);
  });
});
