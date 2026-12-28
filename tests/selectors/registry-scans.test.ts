// @vitest-environment happy-dom
/** How many times the cards walk through the registry and the states, which hold thousands of entries. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  getEntitiesByArea,
  getEntitiesByDomain,
} from '../../src/selectors/house.js';
import type {HomeAssistantExt} from '../../src/types/ha.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../fixtures/mock-hass.js';

/** `target`, and the number of times its keys were listed. */
function counted<T extends object>(target: T): {value: T; scans: () => number} {
  let scans = 0;
  const value = new Proxy(target, {
    ownKeys: (t) => {
      scans += 1;
      return Reflect.ownKeys(t);
    },
  });
  return {value, scans: () => scans};
}

const ROOMS = Array.from({length: 8}, (_, i) => `room${i}`);
const ids = (domain: string) => ROOMS.map((room) => `${domain}.${room}`);

function makeHouse() {
  const all = [...ids('light'), ...ids('climate')];
  const entities = counted(
    Object.fromEntries(
      all.map((id) => [
        id,
        makeMockEntityEntry({entity_id: id, area_id: id.split('.')[1]!}),
      ])
    )
  );
  const states = Object.fromEntries(
    all.map((id) => [
      id,
      makeMockEntity({
        entity_id: id,
        state: id.startsWith('light') ? 'on' : 'heat',
      }),
    ])
  );
  const areas = Object.fromEntries(
    ROOMS.map((room) => [
      room,
      makeMockArea({area_id: room, name: room, floor_id: 'ground'}),
    ])
  );
  const hass: HomeAssistantExt = {
    ...makeMockHass({areas}),
    entities: entities.value,
    states,
  };
  return {hass, entities};
}

async function mount(
  tag: string,
  config: object,
  hass: HomeAssistantExt
): Promise<any> {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag}`, ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe('scans of the registry', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['sci-fi-lights', 'light.room1', 'off'],
    ['sci-fi-climates', 'climate.room1', 'off'],
  ])(
    '%s walks through it once, whatever the rooms and the repaints',
    async (tag, id, state) => {
      const {hass, entities} = makeHouse();
      const el = await mount(tag, {}, hass);
      expect(entities.scans()).toBe(1);
      const render = vi.spyOn(el, 'renderCard');
      el.hass = {
        ...hass,
        states: {...hass.states, [id]: makeMockEntity({entity_id: id, state})},
      };
      await el.updateComplete;
      expect(render).toHaveBeenCalledTimes(1);
      expect(entities.scans()).toBe(1);
    }
  );

  it('sci-fi-hexa-tiles walks through the states once per update, whatever its tiles', async () => {
    const house = makeHouse().hass;
    const alone = makeMockEntity({entity_id: 'switch.alone', state: 'on'});
    const hass = {...house, states: {...house.states, 'switch.alone': alone}};
    const tiles = ['light', 'climate', 'light'].map((entity_kind) => ({
      standalone: false,
      entity_kind,
      entities_to_exclude: ['light.room0'],
    }));
    const el = await mount(
      'sci-fi-hexa-tiles',
      {tiles: [...tiles, {standalone: true, entity: 'switch.alone'}]},
      hass
    );
    const next = counted({
      ...hass.states,
      'climate.room0': makeMockEntity({
        entity_id: 'climate.room0',
        state: 'off',
      }),
    });
    const render = vi.spyOn(el, 'renderCard');
    el.hass = {...hass, states: next.value};
    await el.updateComplete;
    expect(render).toHaveBeenCalledTimes(1);
    expect(next.scans()).toBe(1);
    const watched: string[] = el.getRelevantEntities();
    expect([...watched].sort()).toEqual(
      [...ids('climate'), ...ids('light').slice(1), 'switch.alone'].sort()
    );
  });

  it('sci-fi-hexa-tiles watches the persons and the zones, and what one of two tiles excludes', async () => {
    const watched = ['person.a', 'zone.home', 'light.a'];
    const states = Object.fromEntries(
      [...watched, 'personal.b'].map((id) => [
        id,
        makeMockEntity({entity_id: id, state: 'on'}),
      ])
    );
    const tiles = [
      {entity_kind: 'light', entities_to_exclude: ['light.a']},
      {entity_kind: 'light'},
    ];
    const el = await mount(
      'sci-fi-hexa-tiles',
      {tiles},
      makeMockHass({states, allowImpossibleStates: true})
    );
    expect([...el.getRelevantEntities()].sort()).toEqual([...watched].sort());
  });
});

describe('entities of an area and of a domain', () => {
  const lamp = makeMockEntityEntry({
    entity_id: 'light.lamp',
    area_id: null,
    device_id: 'd',
  });
  const own = makeMockEntityEntry({
    entity_id: 'light.own',
    area_id: 'kitchen',
    device_id: 'd',
  });
  const loose = makeMockEntityEntry({entity_id: 'light.loose', area_id: null});
  const inRoom = (area_id: string | null) =>
    ({d: {id: 'd', area_id}}) as unknown as HomeAssistantExt['devices'];
  const hass: HomeAssistantExt = {
    ...makeMockHass({
      entities: {'light.lamp': lamp, 'light.own': own, 'light.loose': loose},
    }),
    devices: inRoom('salon'),
  };

  it('are those of the area and of its devices', () => {
    expect(getEntitiesByArea(hass, 'salon')).toEqual([lamp]);
    expect(getEntitiesByArea(hass, 'kitchen')).toEqual([own]);
    expect(getEntitiesByArea(hass, 'attic')).toEqual([]);
  });

  it('follow a device moved to another area', () => {
    expect(getEntitiesByArea(hass, 'salon')).toEqual([lamp]);
    expect(
      getEntitiesByArea({...hass, devices: inRoom('attic')}, 'salon')
    ).toEqual([]);
    expect(
      getEntitiesByArea({...hass, devices: inRoom('attic')}, 'attic')
    ).toEqual([lamp]);
  });

  it('are those of the domain, with or without an area', () => {
    expect(getEntitiesByDomain(hass, 'light')).toEqual([lamp, own, loose]);
    expect(getEntitiesByDomain(hass, 'climate')).toEqual([]);
  });

  it('follow a replaced registry', () => {
    const replaced = {...hass, entities: {'light.own': own}};
    expect(getEntitiesByArea(replaced, 'salon')).toEqual([]);
    expect(getEntitiesByDomain(replaced, 'light')).toEqual([own]);
  });
});
