// @vitest-environment happy-dom
/** What a screen reader says, and the tooltip shows, for the buttons that draw only an icon. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../src/cards/bridge/sci-fi-bridge-editor.js';
import '../../src/cards/climates/sci-fi-climates-editor.js';
import '../../src/cards/climates/sf-radiator.js';
import '../../src/cards/hexa-tiles/sci-fi-hexa-tiles-editor.js';
import '../../src/cards/lights/sci-fi-lights-editor.js';
import '../../src/cards/plugs/sci-fi-plugs.js';
import '../../src/cards/vacuum/sci-fi-vacuum-editor.js';
import '../../src/cards/vacuum/sci-fi-vacuum.js';
import '../../src/cards/vehicles/sci-fi-vehicles.js';
import '../../src/cards/water/sci-fi-water-management-editor.js';
import '../../src/components/editor-inputs/sf-editor-accordion.js';
import '../../src/components/sf-wheel.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {settle, tabStops} from '../helpers/keyboard.js';

type Language = 'en' | 'fr';
type Names = Record<Language, string[]>;

async function mount(
  tag: string,
  props: Record<string, unknown>,
  attributes: Record<string, string> = {}
): Promise<Element> {
  const el = Object.assign(document.createElement(tag), props);
  for (const [name, value] of Object.entries(attributes))
    el.setAttribute(name, value);
  document.body.append(el);
  await settle();
  return el;
}

/** Draws a card or an editor on these states, and gives the shared buttons found at `selector`. */
async function shared(
  tag: string,
  language: Language,
  config: Record<string, unknown>,
  selector: string,
  {
    states = {},
    entities = {},
    callApi,
    open,
  }: {
    states?: Record<string, [string, Record<string, unknown>?]>;
    entities?: Record<string, unknown>;
    callApi?: () => Promise<never>;
    open?: string;
  } = {}
): Promise<Element[]> {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag.replace('-editor', '')}`, ...config});
  el.hass = {
    ...makeMockHass({
      language,
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, [state, attributes = {}]]) => [
          entity_id,
          makeMockEntity({entity_id, state, attributes}),
        ])
      ),
      entities: entities as any,
    }),
    ...(callApi && {callApi}),
  };
  document.body.append(el);
  await settle();
  if (open) {
    el.shadowRoot.querySelector(open).click();
    await settle();
  }
  return [...el.shadowRoot.querySelectorAll(selector)];
}

const PEOPLE = {
  'person.ada': ['home', {friendly_name: 'Ada'}],
  'person.bob': ['home', {friendly_name: 'Bob'}],
} as Record<string, [string, Record<string, unknown>]>;
const viewers = (language: Language, visibility: string[] | undefined) =>
  shared(
    'sci-fi-hexa-tiles-editor',
    language,
    {tiles: [{name: 'Door', visibility}]},
    '.visibility-section sf-button',
    {states: PEOPLE}
  );
const vacuums = [
  {
    entity: 'vacuum.up',
    shortcuts: {
      description: [{name: 'Kitchen', segments: [1]}, {segments: [2]}],
    },
  },
  {entity: 'vacuum.down'},
];
const VACUUMS: Record<string, [string]> = {
  'vacuum.up': ['docked'],
  'vacuum.down': ['docked'],
};

/** Each button drawn, and the names its place must give it, in the order of Tab. */
const NAMED: Array<
  [string, (language: Language) => Promise<Element | Element[]>, Names]
> = [
  [
    'a wheel with a label',
    () => mount('sf-wheel', {label: 'Speed'}),
    {
      en: ['Speed: Increase', 'Speed: Decrease'],
      fr: ['Speed : Augmenter', 'Speed : Diminuer'],
    },
  ],
  [
    'a wheel with a label and a text',
    () => mount('sf-wheel', {label: 'Speed', text: 'Fan'}),
    {
      en: ['Speed: Increase', 'Speed: Decrease'],
      fr: ['Speed : Augmenter', 'Speed : Diminuer'],
    },
  ],
  [
    'a wheel with a text alone',
    () => mount('sf-wheel', {text: 'Fan'}),
    {
      en: ['Fan: Increase', 'Fan: Decrease'],
      fr: ['Fan : Augmenter', 'Fan : Diminuer'],
    },
  ],
  [
    'a wheel with neither',
    () => mount('sf-wheel', {}),
    {en: ['Increase', 'Decrease'], fr: ['Augmenter', 'Diminuer']},
  ],
  [
    'a wheel whose host alone is named',
    () => mount('sf-wheel', {}, {'aria-label': 'Speed', title: 'Out of order'}),
    {en: ['Increase', 'Decrease'], fr: ['Augmenter', 'Diminuer']},
  ],
  [
    'the temperature wheel of a radiator',
    async () => {
      const radiator = await mount('sf-radiator', {
        climateEntity: makeMockEntity({
          entity_id: 'climate.salon',
          state: 'heat',
          attributes: {
            friendly_name: 'Salon',
            temperature: 20,
            min_temp: 7,
            max_temp: 30,
            hvac_modes: ['off', 'heat'],
            preset_modes: [],
          },
        }),
      });
      return radiator.shadowRoot!.querySelector('sf-wheel')!;
    },
    {
      en: ['Temperature: Increase', 'Temperature: Decrease'],
      fr: ['Température : Augmenter', 'Température : Diminuer'],
    },
  ],
  [
    'the delete button beside an editor panel',
    () => mount('sf-editor-accordion', {title: 'Shortcut', deletable: true}),
    {en: ['Delete'], fr: ['Supprimer']},
  ],
  [
    'the plugs, by their name, that of Home Assistant or their id',
    (language) =>
      shared(
        'sci-fi-plugs',
        language,
        {
          devices: [
            {device_id: 'a', entity_id: 'switch.a', name: 'Lamp'},
            {device_id: 'b', entity_id: 'switch.b'},
            {device_id: 'c', entity_id: 'switch.c'},
          ],
        },
        '.footer sf-button',
        {
          states: {
            'switch.a': ['on'],
            'switch.b': ['on', {friendly_name: 'Heater'}],
          },
        }
      ),
    {
      en: ['Previous', 'Lamp', 'Heater', 'switch.c', 'Next'],
      fr: ['Précédent', 'Lamp', 'Heater', 'switch.c', 'Suivant'],
    },
  ],
  [
    'the retry of the power history',
    (language) =>
      shared(
        'sci-fi-plugs',
        language,
        {
          devices: [
            {
              device_id: 'a',
              entity_id: 'switch.a',
              name: 'Lamp',
              sensors: {'sensor.power': {power: true, show: true}},
            },
          ],
        },
        '.history-error sf-button',
        {
          states: {'switch.a': ['on'], 'sensor.power': ['4']},
          callApi: () => Promise.reject(new Error('500')),
        }
      ),
    {en: ['Retry'], fr: ['Réessayer']},
  ],
  [
    'the actions and shortcuts of a vacuum',
    (language) =>
      shared('sci-fi-vacuum', language, {vacuums}, '.actions sf-button', {
        states: VACUUMS,
      }),
    {
      en: ['Start', 'Pause', 'Stop', 'Return to base', 'Kitchen', 'Shortcut 2'],
      fr: [
        'Démarrer',
        'Pause',
        'Arrêter',
        'Retour à la base',
        'Kitchen',
        'Raccourci 2',
      ],
    },
  ],
  [
    'the arrows between the vacuums',
    (language) =>
      shared('sci-fi-vacuum', language, {vacuums}, '.devices sf-button', {
        states: VACUUMS,
      }),
    {en: ['Previous', 'Next'], fr: ['Précédent', 'Suivant']},
  ],
  [
    'the arrows between the vehicles',
    (language) =>
      shared(
        'sci-fi-vehicles',
        language,
        {
          vehicles: [
            {id: 'a', name: 'Car'},
            {id: 'b', name: 'Van'},
          ],
        },
        '.header sf-button'
      ),
    {en: ['Previous', 'Next'], fr: ['Précédent', 'Suivant']},
  ],
  [
    'the map of a vehicle',
    async (language) => {
      const states = {
        'device_tracker.car': makeMockEntity({
          entity_id: 'device_tracker.car',
          state: 'home',
          attributes: {latitude: 45, longitude: 4},
        }),
      };
      const vehicle = await mount('sf-landspeeder', {
        vehicle: {id: 'a', name: 'Car', location: 'device_tracker.car'},
        hass: makeMockHass({language, states}),
      });
      return [...vehicle.shadowRoot!.querySelectorAll('.location sf-button')];
    },
    {en: ['Open in maps'], fr: ['Ouvrir dans les cartes']},
  ],
  [
    'the way back from an icon of the climates editor',
    (language) =>
      shared('sci-fi-climates-editor', language, {}, '.editor sf-button', {
        open: '.edit-btn',
      }),
    {en: ['Back'], fr: ['Retour']},
  ],
  [
    'the custom lights of the editor',
    (language) =>
      shared(
        'sci-fi-lights-editor',
        language,
        {custom_entities: {'light.desk': {}}},
        '.entity-row sf-button'
      ),
    {en: ['Delete'], fr: ['Supprimer']},
  ],
  [
    'the way back from a custom light',
    (language) =>
      shared(
        'sci-fi-lights-editor',
        language,
        {custom_entities: {'light.desk': {}}},
        '.editor .head sf-button',
        {open: '.edit-btn'}
      ),
    {en: ['Back'], fr: ['Retour']},
  ],
  [
    'the shortcuts and the vacuum of the editor',
    (language) =>
      shared(
        'sci-fi-vacuum-editor',
        language,
        {vacuums},
        '.container .delete-btn sf-button',
        {states: VACUUMS}
      ),
    {
      en: ['Delete shortcut', 'Delete shortcut', 'Delete vacuum'],
      fr: [
        'Supprimer le raccourci',
        'Supprimer le raccourci',
        'Supprimer l’aspirateur',
      ],
    },
  ],
  [
    'a shortcut open in the vacuum editor',
    (language) =>
      shared('sci-fi-vacuum-editor', language, {vacuums}, '.editor sf-button', {
        states: VACUUMS,
        open: '.row .edit-btn',
      }),
    {
      en: ['Back', 'Delete', 'Delete shortcut'],
      fr: ['Retour', 'Supprimer', 'Supprimer le raccourci'],
    },
  ],
  [
    'a state of the hexa tiles editor',
    (language) =>
      shared(
        'sci-fi-hexa-tiles-editor',
        language,
        {tiles: [{name: 'Door', states: {on: {}}}]},
        '.state-remove'
      ),
    {en: ['Remove'], fr: ['Retirer']},
  ],
  [
    'the people a tile is shown to',
    (language) => viewers(language, ['person.ada']),
    {
      en: ['Remove Ada from the viewers', 'Add Bob to the viewers'],
      fr: [
        'Retirer Ada de la liste des personnes',
        'Ajouter Bob à la liste des personnes',
      ],
    },
  ],
  [
    'the people of a tile shown to everyone',
    (language) => viewers(language, []),
    {
      en: ['Add Ada to the viewers', 'Add Bob to the viewers'],
      fr: [
        'Ajouter Ada à la liste des personnes',
        'Ajouter Bob à la liste des personnes',
      ],
    },
  ],
  [
    'the crew of the bridge editor',
    (language) =>
      shared(
        'sci-fi-bridge-editor',
        language,
        {persons: [{entity: 'person.ada'}]},
        '.people-row sf-button',
        {states: PEOPLE}
      ),
    {en: ['Hide Ada', 'Show Bob'], fr: ['Masquer Ada', 'Afficher Bob']},
  ],
  [
    'the entities of the water editor',
    (language) =>
      shared(
        'sci-fi-water-management-editor',
        language,
        {ignored_entities: ['switch.tap']},
        '.people-row sf-button',
        {
          states: {
            'switch.pump': ['on', {friendly_name: 'Pump'}],
            'switch.tap': ['off', {friendly_name: 'Tap'}],
          },
          entities: Object.fromEntries(
            ['switch.pump', 'switch.tap'].map((entity_id) => [
              entity_id,
              makeMockEntityEntry({
                entity_id,
                domain: 'switch',
                labels: ['water'],
              }),
            ])
          ),
        }
      ),
    {en: ['Hide Pump', 'Show Tap'], fr: ['Masquer Pump', 'Afficher Tap']},
  ],
];

afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
});

describe.each(['en', 'fr'] as const)(
  'the buttons that draw only an icon, in %s',
  (language) => {
    it.each(NAMED)('%s', async (_place, draw, names) => {
      await setLocale(language);
      const buttons = [await draw(language)]
        .flat()
        .flatMap((el) => tabStops(el));
      expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(
        names[language]
      );
      expect(buttons.map((b) => b.getAttribute('title'))).toEqual(
        names[language]
      );
      expect(buttons.map((b) => b.getAttribute('role'))).toEqual(
        names[language].map(() => null)
      );
    });
  }
);
