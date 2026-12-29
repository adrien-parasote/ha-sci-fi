// @vitest-environment happy-dom
/** The floor the lights and the water cards open on, and the one they fall back to when theirs is gone. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import type {HassFloor} from '../../src/types/ha.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {type Card, all, setUpPage, settle} from './workbench-page.js';

const LIGHTS = 'sci-fi-lights';
const WATER = 'sci-fi-water-management';
const CARDS = [LIGHTS, WATER];

type Floor = Partial<HassFloor> & {floor_id: string};
const FLOORS: Floor[] = [
  {floor_id: 'cellar_id', name: 'Cellar'},
  {floor_id: 'ground_id', name: 'Rez-de-Chaussée'},
  {floor_id: 'Upper_ID', name: 'Étage'},
];

/** Floors in this order, each of one room; the rooms of `equipped` hold a light and a water pump. */
function house(equipped: readonly string[], floors = FLOORS): unknown {
  const devices = equipped.flatMap((floor) => [
    {entity_id: `light.${floor}`.toLowerCase(), floor},
    {entity_id: `switch.${floor}`.toLowerCase(), floor},
  ]);
  return makeMockHass({
    language: 'en',
    floors: Object.fromEntries(
      floors.map((floor, level) => [
        floor.floor_id,
        makeMockFloor({level, ...floor}),
      ])
    ),
    areas: Object.fromEntries(
      floors.map(({floor_id}) => [
        `room_${floor_id}`,
        makeMockArea({area_id: `room_${floor_id}`, floor_id}),
      ])
    ),
    entities: Object.fromEntries(
      devices.map(({entity_id, floor}) => [
        entity_id,
        makeMockEntityEntry({
          entity_id,
          area_id: `room_${floor}`,
          labels: entity_id.startsWith('switch.') ? ['water'] : [],
        }),
      ])
    ),
    states: Object.fromEntries(
      devices.map(({entity_id}) => [
        entity_id,
        makeMockEntity({entity_id, state: 'off'}),
      ])
    ),
  });
}

const EVERYWHERE = FLOORS.map(({floor_id}) => floor_id);

async function mount(
  tag: string,
  first_floor_to_render: string | undefined,
  hass: unknown
): Promise<Card> {
  const card = document.createElement(tag) as Card;
  card.setConfig({type: `custom:${tag}`, first_floor_to_render});
  card.hass = hass;
  document.body.appendChild(card);
  await settle();
  return card;
}

/** The places, in the selector, of the hexagons shown as chosen. */
const chosen = (card: Card): number[] =>
  all(card, '.floor-hexa').flatMap((hexa, index) =>
    hexa.getAttribute('aria-current') === 'true' ? [index] : []
  );
const opened = (card: Card): string[] =>
  chosen(card).map((index) => all(card, '.floor-hexa')[index]!.title);

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the configured floor', () => {
  const asked = [
    ['its identifier', 'ground_id', 'Rez-de-Chaussée'],
    ['its identifier in another case', 'GROUND_ID', 'Rez-de-Chaussée'],
    ['an identifier written in lower case', 'upper_id', 'Étage'],
    ['its name', 'Rez-de-Chaussée', 'Rez-de-Chaussée'],
    ['its name in another case', 'REZ-DE-CHAUSSÉE', 'Rez-de-Chaussée'],
    ['a part of its name', 'Rez', 'Cellar'],
    ['spaces around its name', ' Étage ', 'Cellar'],
    ['a floor the house does not have', 'attic', 'Cellar'],
    ['an empty text', '', 'Cellar'],
    ['nothing', undefined, 'Cellar'],
  ] as const;

  it.each(CARDS.flatMap((tag) => asked.map((row) => [tag, ...row] as const)))(
    '%s, asked by %s',
    async (tag, _how, configured, expected) => {
      expect(opened(await mount(tag, configured, house(EVERYWHERE)))).toEqual([
        expected,
      ]);
    }
  );

  it.each(CARDS)(
    '%s: the first floor that answers, by identifier or by name',
    async (tag) => {
      const twice = (floors: Floor[]): unknown =>
        house(
          floors.map(({floor_id}) => floor_id),
          floors
        );
      const other = {floor_id: 'other', name: 'Other'};
      const byName = {floor_id: 'a', name: 'Same'};
      const byId = {floor_id: 'same', name: 'B'};
      expect(
        opened(await mount(tag, 'SAME', twice([other, byName, byId])))
      ).toEqual(['Same']);
      expect(
        opened(await mount(tag, 'SAME', twice([other, byId, byName])))
      ).toEqual(['B']);
    }
  );

  it.each(CARDS)(
    '%s: a floor without a name does not hide the next one',
    async (tag) => {
      const floors = [
        {floor_id: 'a', name: 'A'},
        {floor_id: 'b', name: undefined as never},
        {floor_id: 'c', name: 'C'},
      ];
      expect(
        opened(await mount(tag, 'c', house(['a', 'b', 'c'], floors)))
      ).toEqual(['C']);
      expect(
        opened(await mount(tag, 'C', house(['a', 'b', 'c'], floors)))
      ).toEqual(['C']);
    }
  );

  it.each([
    [LIGHTS, undefined, 0],
    [LIGHTS, '', 0],
    [WATER, undefined, 1],
    [WATER, '', 0],
  ])(
    '%s, asked for %j in a house where a floor has no name: the one at place %i',
    async (tag, configured, place) => {
      const floors = [
        {floor_id: 'a', name: 'A'},
        {floor_id: 'b', name: undefined as never},
      ];
      expect(
        chosen(await mount(tag, configured, house(['a', 'b'], floors)))
      ).toEqual([place]);
    }
  );

  it.each([
    [LIGHTS, 0],
    [WATER, 1],
  ])(
    '%s, asked for an empty text in a house where a name is empty: the one at place %i',
    async (tag, place) => {
      const floors = [
        {floor_id: 'a', name: 'A'},
        {floor_id: 'b', name: ''},
      ];
      expect(chosen(await mount(tag, '', house(['a', 'b'], floors)))).toEqual([
        place,
      ]);
    }
  );
});

describe('the lights card without its floor', () => {
  it('opens the configured floor even when it has no light', async () => {
    const hass = house(['Upper_ID']);
    expect(opened(await mount(LIGHTS, 'ground_id', hass))).toEqual([
      'Rez-de-Chaussée',
    ]);
    expect(opened(await mount(LIGHTS, 'REZ-DE-CHAUSSÉE', hass))).toEqual([
      'Rez-de-Chaussée',
    ]);
  });

  it.each([undefined, 'attic'])(
    'asked for %s, opens the first floor with lights, else the first',
    async (configured) => {
      expect(
        opened(
          await mount(LIGHTS, configured, house(['ground_id', 'Upper_ID']))
        )
      ).toEqual(['Rez-de-Chaussée']);
      expect(opened(await mount(LIGHTS, configured, house([])))).toEqual([
        'Cellar',
      ]);
    }
  );

  it('goes back to the configured floor when the open one leaves the house', async () => {
    const card = await mount(LIGHTS, 'ÉTAGE', house(EVERYWHERE));
    all(card, '.floor-hexa')[1]!.click();
    await settle();
    expect(opened(card)).toEqual(['Rez-de-Chaussée']);
    card.hass = house(
      ['cellar_id', 'Upper_ID'],
      FLOORS.filter(({floor_id}) => floor_id !== 'ground_id')
    );
    await settle();
    expect(opened(card)).toEqual(['Étage']);
  });
});

describe('the water card without its floor', () => {
  it('opens the first floor of its selector when the configured one has no water', async () => {
    const hass = house(['ground_id', 'Upper_ID']);
    for (const configured of ['cellar_id', 'CELLAR', 'attic', undefined])
      expect(opened(await mount(WATER, configured, hass))).toEqual([
        'Rez-de-Chaussée',
      ]);
  });

  it('keeps the open floor while it has water, then goes back to the configured one', async () => {
    const card = await mount(WATER, 'ÉTAGE', house(EVERYWHERE));
    expect(opened(card)).toEqual(['Étage']);
    all(card, '.floor-hexa')[1]!.click();
    await settle();
    card.hass = house(['ground_id', 'Upper_ID']);
    await settle();
    expect(opened(card)).toEqual(['Rez-de-Chaussée']);
    card.hass = house(['cellar_id', 'Upper_ID']);
    await settle();
    expect(opened(card)).toEqual(['Étage']);
  });

  it('comes back to the open floor after a house without water', async () => {
    const card = await mount(WATER, 'cellar_id', house(EVERYWHERE));
    all(card, '.floor-hexa')[1]!.click();
    await settle();
    card.hass = house([]);
    await settle();
    expect(opened(card)).toEqual([]);
    card.hass = house(EVERYWHERE);
    await settle();
    expect(opened(card)).toEqual(['Rez-de-Chaussée']);
  });
});
