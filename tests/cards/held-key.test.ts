// @vitest-environment happy-dom
/** A key held down is one activation, on every native button of the cards. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../src/cards/hexa-tiles/sci-fi-hexa-tiles.js';
import '../../src/cards/lights/sci-fi-lights.js';
import '../../src/cards/tv/sci-fi-tv.js';
import '../../src/cards/water/sci-fi-water-management.js';
import '../../src/components/buttons/sf-button-card.js';
import '../../src/components/sf-hexa-row.js';
import '../../src/components/sf-wheel.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {press, settle, tabStops, tabTo} from '../helpers/keyboard.js';
import {mountCard, twoFloors} from '../helpers/two-floors.js';

interface Held {
  tag: string;
  props: Record<string, unknown>;
  /** What the button does, told by this event. */
  event: string;
}

const HELD: Array<[string, Held]> = [
  [
    'sf-button',
    {tag: 'sf-button', props: {label: 'Next'}, event: 'button-click'},
  ],
  [
    'sf-button-card',
    {
      tag: 'sf-button-card',
      props: {title: 'Eco', text: 'On'},
      event: 'button-click',
    },
  ],
  [
    'an arrow of sf-wheel',
    {
      tag: 'sf-wheel',
      props: {
        items: [
          {id: '1', text: '19°C'},
          {id: '2', text: '20°C'},
        ],
        selectedId: '1',
      },
      event: 'wheel-change',
    },
  ],
  [
    'a cell of sf-hexa-row',
    {
      tag: 'sf-hexa-row',
      props: {
        cells: [
          {
            id: 'up',
            name: 'Up',
            state: 'off',
            selected: false,
            active: 'off',
            icon: 'mdi:home',
          },
        ],
      },
      event: 'cell-selected',
    },
  ],
];

afterEach(() => {
  document.body.replaceChildren();
});

describe('a held key', () => {
  it.each(HELD)('activates %s once', async (_name, {tag, props, event}) => {
    const el = Object.assign(document.createElement(tag), props);
    const told = vi.fn();
    el.addEventListener(event, told);
    document.body.append(el);
    await settle();
    tabStops(document.body)[0]!.focus();

    await press('Enter', 3);
    expect(told, 'Enter').toHaveBeenCalledTimes(1);
    await press(' ', 3);
    expect(told, 'Space').toHaveBeenCalledTimes(2);
  });
});

const weather = {
  'weather.home': makeMockEntity({
    entity_id: 'weather.home',
    state: 'sunny',
    attributes: {friendly_name: 'Lyon'},
  }),
};

/** Each hexagon a card draws, its name, and what a browser or Home Assistant is told when it acts. */
const HEXAGONS: Array<
  [string, string, (told: () => void) => Promise<HTMLElement>]
> = [
  [
    'a floor of the lights',
    'Up',
    async (told) => {
      const card = await mountCard('sci-fi-lights', twoFloors('light', 'on'));
      card.addEventListener('click', told);
      return card;
    },
  ],
  [
    'a room of the lights',
    'Kitchen',
    async (told) => {
      const card = await mountCard('sci-fi-lights', twoFloors('light', 'on'));
      card.addEventListener('click', told);
      return card;
    },
  ],
  [
    'a floor of the water',
    'Up',
    async (told) => {
      const card = await mountCard(
        'sci-fi-water-management',
        twoFloors('switch', 'on')
      );
      card.addEventListener('click', told);
      return card;
    },
  ],
  [
    'a source of the TV',
    'Netflix',
    (told) => {
      const states = {
        'media_player.tv': makeMockEntity({
          entity_id: 'media_player.tv',
          state: 'on',
        }),
      };
      const callService = (_domain: string, service: string) => {
        if (service === 'select_source') told();
        return Promise.resolve({});
      };
      return mountCard(
        'sci-fi-tv',
        makeMockHass({callService, states} as any),
        {entity: 'media_player.tv', sources: ['HDMI 1', 'Netflix']}
      );
    },
  ],
  [
    'the weather tile',
    'Lyon',
    (told) => {
      window.addEventListener('location-changed', told);
      return mountCard('sci-fi-hexa-tiles', makeMockHass({states: weather}), {
        tiles: [],
        weather: {
          activate: true,
          weather_entity: 'weather.home',
          link: '/meteo',
        },
      });
    },
  ],
];

describe('a key held on a hexagon', () => {
  it.each(HEXAGONS)('activates %s once', async (_name, name, draw) => {
    const told = vi.fn();
    const card = await draw(told);
    await tabTo(card, name);
    told.mockClear();

    await press('Enter', 3);
    expect(told, 'Enter').toHaveBeenCalledTimes(1);
    await press(' ', 3);
    expect(told, 'Space').toHaveBeenCalledTimes(2);
    window.removeEventListener('location-changed', told);
  });
});
