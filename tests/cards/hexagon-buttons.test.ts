// @vitest-environment happy-dom
/** The hexagons the cards draw themselves: real buttons, named, that hold what a button may hold. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/cards/hexa-tiles/sci-fi-hexa-tiles.js';
import '../../src/cards/lights/sci-fi-lights.js';
import '../../src/cards/tv/sci-fi-tv.js';
import '../../src/cards/water/sci-fi-water-management.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {
  focused,
  nameOf,
  press,
  settle,
  tabStops,
  tabTo,
} from '../helpers/keyboard.js';
import {mountCard, twoFloors} from '../helpers/two-floors.js';

const hexagons = (card: HTMLElement, selector: string) => [
  ...card.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];
const current = (buttons: Element[]) =>
  buttons
    .filter((b) => b.hasAttribute('aria-current'))
    .map((b) => `${nameOf(b)}=${b.getAttribute('aria-current')}`);

const tv = (
  attributes: Record<string, unknown>,
  callService = vi.fn().mockResolvedValue({})
) =>
  makeMockHass({
    callService,
    states: {
      'media_player.tv': makeMockEntity({
        entity_id: 'media_player.tv',
        state: 'on',
        attributes,
      }),
    },
  });
const TV = {
  entity: 'media_player.tv',
  sources: ['HDMI 1', 'Netflix', {action: 'call-service'}],
};

const weather = (state = 'sunny') =>
  makeMockHass({
    states: {
      'weather.home': makeMockEntity({
        entity_id: 'weather.home',
        state,
        attributes: {friendly_name: 'Lyon'},
      }),
    },
  });
const WEATHER = {activate: true, weather_entity: 'weather.home'};

afterEach(() => {
  document.body.replaceChildren();
});

describe('the hexagons of the cards', () => {
  it.each([
    [
      'the floors of the lights',
      '.floor-hexa',
      () => mountCard('sci-fi-lights', twoFloors('light', 'on')),
      ['Ground', 'Up'],
      ['Ground', 'Up'],
    ],
    [
      'the rooms of the lights',
      '.area-hexa',
      () => mountCard('sci-fi-lights', twoFloors('light', 'on')),
      ['Living room', 'Kitchen'],
      ['Living room', 'Kitchen'],
    ],
    [
      'the floors of the water',
      '.floor-hexa',
      () => mountCard('sci-fi-water-management', twoFloors('switch', 'on')),
      ['Ground', 'Up'],
      ['Ground', 'Up'],
    ],
    [
      'the sources of the TV',
      '.source-hexa',
      () => mountCard('sci-fi-tv', tv({}), TV),
      ['HDMI 1', 'Netflix', 'Source 3'],
      [
        'Sélectionner la Source: HDMI 1',
        'Sélectionner la Source: Netflix',
        'Sélectionner la Source: Source 3',
      ],
    ],
    [
      'the weather tile with a link',
      '.weather-tile',
      () =>
        mountCard('sci-fi-hexa-tiles', weather(), {
          tiles: [],
          weather: {...WEATHER, link: '/meteo'},
        }),
      ['Lyon'],
      [null],
    ],
  ])(
    '%s are named native buttons with no block inside',
    async (_name, selector, draw, names, titles) => {
      const buttons = hexagons(await draw(), selector);
      expect(buttons.map(nameOf)).toEqual(names);
      expect(buttons.map((b) => b.getAttribute('title'))).toEqual(titles);
      for (const button of buttons) {
        expect([
          button.localName,
          button.getAttribute('type'),
          button.getAttribute('role'),
        ]).toEqual(['button', 'button', null]);
        expect(button.querySelector('.hexa-content')!.localName).toBe('span');
        expect(button.querySelector('div')).toBeNull();
      }
    }
  );
});

describe('the weather tile', () => {
  const navigated = vi.fn();
  beforeEach(() => {
    navigated.mockClear();
    window.addEventListener('location-changed', navigated);
  });
  afterEach(() => {
    window.removeEventListener('location-changed', navigated);
  });

  it('opens its link once per click, Enter or Space', async () => {
    const card = await mountCard('sci-fi-hexa-tiles', weather(), {
      tiles: [],
      weather: {...WEATHER, link: '/meteo'},
    });
    const tile = await tabTo(card, 'Lyon');
    expect(tile.classList.contains('weather-tile')).toBe(true);
    tile.click();
    expect(navigated).toHaveBeenCalledTimes(1);
    await press('Enter');
    expect(navigated).toHaveBeenCalledTimes(2);
    await press(' ');
    expect(navigated).toHaveBeenCalledTimes(3);
  });

  it('is no button without a link: Tab skips it and a click opens nothing', async () => {
    const card = await mountCard('sci-fi-hexa-tiles', weather(), {
      tiles: [],
      weather: WEATHER,
    });
    const tile = hexagons(card, '.weather-tile')[0]!;
    expect([
      tile.localName,
      tile.getAttribute('role'),
      tile.getAttribute('tabindex'),
    ]).toEqual(['div', null, null]);
    expect(tile.textContent).toContain('Lyon');
    expect(tabStops(card)).toEqual([]);
    tile.click();
    expect(navigated).not.toHaveBeenCalled();
  });
});

describe('the sources of the TV', () => {
  it('chooses a source with Enter, and marks it once the TV plays it', async () => {
    const callService = vi.fn().mockResolvedValue({});
    const card = await mountCard(
      'sci-fi-tv',
      tv({source: 'HDMI 1'}, callService),
      TV
    );
    expect(current(hexagons(card, '.source-hexa'))).toEqual(['HDMI 1=true']);

    const source = await tabTo(card, 'Netflix');
    await press('Enter');
    expect(callService.mock.calls).toEqual([
      [
        'media_player',
        'select_source',
        {entity_id: 'media_player.tv', source: 'Netflix'},
      ],
    ]);
    expect(current(hexagons(card, '.source-hexa'))).toEqual(['HDMI 1=true']);

    (card as any).hass = tv({source: 'Netflix'}, callService);
    await settle();
    expect(current(hexagons(card, '.source-hexa'))).toEqual(['Netflix=true']);
    expect(focused()).toBe(source);
  });
});

describe('the floors and rooms of the lights', () => {
  const shown = (card: HTMLElement) => ({
    floor: current(hexagons(card, '.floor-hexa')),
    room: current(hexagons(card, '.area-hexa')),
    title: card.shadowRoot!.querySelector('.area-title')!.textContent.trim(),
    lights: [...card.shadowRoot!.querySelectorAll('.light-btn')].map((b) =>
      b.textContent.trim()
    ),
  });

  it('are reached once each, in the order they are drawn, and lead to the lights of a room as a click does', async () => {
    const card = await mountCard('sci-fi-lights', twoFloors('light', 'on'));
    const reached = tabStops(card)
      .filter((b) => b.matches('.floor-hexa, .area-hexa'))
      .map(nameOf);
    expect(reached).toEqual(['Ground', 'Up', 'Living room', 'Kitchen']);

    await tabTo(card, 'Up');
    await press('Enter');
    await tabTo(card, 'Office');
    await press('Enter');
    const byKey = shown(card);
    expect(byKey).toMatchObject({
      floor: ['Up=true'],
      room: ['Office=true'],
      title: 'Office',
    });
    expect(byKey.lights).toHaveLength(1);
    expect(byKey.lights[0]).toContain('office light');

    document.body.replaceChildren();
    const clicked = await mountCard('sci-fi-lights', twoFloors('light', 'on'));
    hexagons(clicked, '.floor-hexa')[1]!.click();
    await settle();
    hexagons(clicked, '.area-hexa')[1]!.click();
    await settle();
    expect(shown(clicked)).toEqual(byKey);
  });
});
