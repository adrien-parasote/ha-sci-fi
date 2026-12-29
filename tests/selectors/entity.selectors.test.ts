import {describe, expect, it} from 'vitest';

import {
  getClimateEntities,
  getClimateEntitiesExcluding,
  isClimateOn,
} from '../../src/selectors/climate.js';
import {
  countActiveLights,
  getLightEntities,
  hasActiveLights,
} from '../../src/selectors/light.js';
import {
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../fixtures/mock-hass.js';

describe('entity selectors', () => {
  // TC-206: countActiveLights correct count
  it('TC-206: countActiveLights() returns count of on lights', () => {
    const hass = makeMockHass({
      entities: {
        'light.a': makeMockEntityEntry({
          entity_id: 'light.a',
          area_id: 'living_room',
          domain: 'light',
        }),
        'light.b': makeMockEntityEntry({
          entity_id: 'light.b',
          area_id: 'living_room',
          domain: 'light',
        }),
        'light.c': makeMockEntityEntry({
          entity_id: 'light.c',
          area_id: 'living_room',
          domain: 'light',
        }),
      },
      states: {
        'light.a': makeMockEntity({entity_id: 'light.a', state: 'on'}),
        'light.b': makeMockEntity({entity_id: 'light.b', state: 'on'}),
        'light.c': makeMockEntity({entity_id: 'light.c', state: 'off'}),
      },
    });
    expect(countActiveLights(hass, 'living_room')).toBe(2);
  });

  it('getLightEntities() returns only light domain entities', () => {
    const hass = makeMockHass();
    const lights = getLightEntities(hass, 'living_room');
    expect(lights.every((e) => e.entity_id.startsWith('light.'))).toBe(true);
  });

  it('hasActiveLights() returns true if any light is on', () => {
    const hass = makeMockHass(); // light.salon is 'on' in living_room
    expect(hasActiveLights(hass, 'living_room')).toBe(true);
  });

  it('hasActiveLights() returns false when all lights are off', () => {
    const hass = makeMockHass({
      entities: {
        'light.a': makeMockEntityEntry({
          entity_id: 'light.a',
          area_id: 'living_room',
          domain: 'light',
        }),
      },
      states: {
        'light.a': makeMockEntity({entity_id: 'light.a', state: 'off'}),
      },
    });
    expect(hasActiveLights(hass, 'living_room')).toBe(false);
  });

  // TC-204: getClimateEntities skips non-climate
  it('TC-204: getClimateEntities() returns only climate domain entries', () => {
    const hass = makeMockHass();
    const climates = getClimateEntities(hass);
    expect(climates).toHaveLength(1);
    expect(climates[0]?.entity_id).toBe('climate.salon');
  });

  it('getClimateEntitiesExcluding() filters out excluded ids', () => {
    const hass = makeMockHass({
      entities: {
        'climate.a': makeMockEntityEntry({
          entity_id: 'climate.a',
          area_id: 'living_room',
          domain: 'climate',
        }),
        'climate.b': makeMockEntityEntry({
          entity_id: 'climate.b',
          area_id: 'kitchen',
          domain: 'climate',
        }),
      },
      states: {},
    });
    const result = getClimateEntitiesExcluding(hass, ['climate.a']);
    expect(result).toHaveLength(1);
    expect(result[0]?.entity_id).toBe('climate.b');
  });

  it('isClimateOn() returns true when state is not off', () => {
    const hass = makeMockHass(); // climate.salon state = 'heat'
    expect(isClimateOn(hass, 'climate.salon')).toBe(true);
  });

  it('isClimateOn() returns false when state is off', () => {
    const hass = makeMockHass({
      states: {
        'climate.salon': makeMockEntity({
          entity_id: 'climate.salon',
          state: 'off',
        }),
      },
      entities: {
        'climate.salon': makeMockEntityEntry({
          entity_id: 'climate.salon',
          area_id: 'living_room',
          domain: 'climate',
        }),
      },
    });
    expect(isClimateOn(hass, 'climate.salon')).toBe(false);
  });

  // Reads are counted, not timed: a duration depends on what else the machine is doing.
  it('IT-202: getLightEntities() reads the registry entries in linear proportion', () => {
    const readsFor = (count: number): number => {
      let reads = 0;
      const entities = Object.fromEntries(
        Array.from({length: count}, (_, i) => {
          const domain = i % 5 === 0 ? 'light' : 'switch';
          const entry = makeMockEntityEntry({
            entity_id: `${domain}.entity_${i}`,
            area_id: 'living_room',
            domain,
          });
          const counted = new Proxy(entry, {
            get: (target, key, receiver) => {
              reads++;
              return Reflect.get(target, key, receiver) as unknown;
            },
          });
          return [entry.entity_id, counted];
        })
      );
      const hass = makeMockHass({entities, states: {}});
      expect(getLightEntities(hass, 'living_room')).toHaveLength(count / 5);
      return reads;
    };
    const reads = readsFor(500);
    expect(reads).toBeGreaterThanOrEqual(500);
    expect(readsFor(1000)).toBeLessThanOrEqual(2 * reads);
  });
});
