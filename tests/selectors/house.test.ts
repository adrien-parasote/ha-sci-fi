import {describe, expect, it, vi} from 'vitest';

import {
  getAreaById,
  getAreas,
  getAreasByFloor,
  getEntitiesByArea,
  getEntitiesByAreaAndDomain,
  getFloorById,
  getFloors,
} from '../../src/selectors/house.js';
import {
  makeMockArea,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';

describe('house selectors', () => {
  describe('floors', () => {
    it('TC-201: getFloors() returns floors sorted by level, nulls last', () => {
      const hass = makeMockHass({
        floors: {
          null1: makeMockFloor({floor_id: 'null1', level: null}),
          level2: makeMockFloor({floor_id: 'level2', level: 2}),
          level0: makeMockFloor({floor_id: 'level0', level: 0}),
          null2: makeMockFloor({floor_id: 'null2', level: null}),
        },
      });

      const floors = getFloors(hass);
      expect(floors.length).to.equal(4);
      expect(floors[0]!.floor_id).to.equal('level0');
      expect(floors[1]!.floor_id).to.equal('level2');
      expect(floors[2]!.floor_id).to.equal('null1');
      expect(floors[3]!.floor_id).to.equal('null2');
    });

    it('TC-205: getFloors() returns [] when floors registry is empty', () => {
      const hass = makeMockHass({floors: {}});
      expect(getFloors(hass)).toEqual([]);
    });

    it('getFloors returns empty array if floors property does not exist on hass', () => {
      const hass = makeMockHass();
      delete (hass as unknown as any).floors;
      expect(getFloors(hass)).to.deep.equal([]);
    });

    it('getFloorById returns the correct floor', () => {
      const hass = makeMockHass();
      const floor = getFloorById(hass, 'ground');
      expect(floor).to.exist;
      expect(floor!.floor_id).to.equal('ground');
    });

    it('getFloorById() returns undefined for unknown floor id', () => {
      const hass = makeMockHass();
      expect(getFloorById(hass, 'rooftop')).toBeUndefined();
    });
  });

  describe('areas', () => {
    it('getAreas returns all areas', () => {
      const hass = makeMockHass();
      const areas = getAreas(hass);
      expect(areas.length).to.be.greaterThan(0);
    });

    it('getAreas returns empty array if no areas exist', () => {
      const hass = makeMockHass();
      delete (hass as unknown as any).areas;
      expect(getAreas(hass)).to.deep.equal([]);
    });

    it('TC-202: getAreasByFloor returns areas matching floor_id', () => {
      const hass = makeMockHass({
        areas: {
          area1: makeMockArea({area_id: 'area1', floor_id: 'floor1'}),
          area2: makeMockArea({area_id: 'area2', floor_id: 'floor1'}),
          area3: makeMockArea({area_id: 'area3', floor_id: 'floor2'}),
        },
      });

      const areas = getAreasByFloor(hass, 'floor1');
      expect(areas.length).to.equal(2);
      expect(areas.every((a) => a.floor_id === 'floor1')).to.be.true;
    });

    it('TC-208: getAreasByFloor() returns [] when floor has no areas', () => {
      const hass = makeMockHass();
      const areas = getAreasByFloor(hass, 'nonexistent_floor');
      expect(areas).toEqual([]);
    });

    it('getAreaById returns the correct area', () => {
      const hass = makeMockHass();
      const area = getAreaById(hass, 'living_room');
      expect(area).to.exist;
      expect(area!.area_id).to.equal('living_room');
    });
  });

  describe('entities', () => {
    it('TC-203: getEntitiesByArea returns entries matching area_id', () => {
      const hass = makeMockHass({
        entities: {
          'light.1': makeMockEntityEntry({
            entity_id: 'light.1',
            area_id: 'area1',
          }),
          'light.2': makeMockEntityEntry({
            entity_id: 'light.2',
            area_id: 'area1',
          }),
          'light.3': makeMockEntityEntry({
            entity_id: 'light.3',
            area_id: 'area2',
          }),
        },
      });

      const entities = getEntitiesByArea(hass, 'area1');
      expect(entities.length).to.equal(2);
    });

    it('getEntitiesByArea returns empty array if no entities exist', () => {
      const hass = makeMockHass();
      delete (hass as unknown as any).entities;
      expect(getEntitiesByArea(hass, 'area1')).to.deep.equal([]);
    });

    it('getEntitiesByAreaAndDomain filters by domain and excludes disabled', () => {
      const hass = makeMockHass({
        entities: {
          'light.1': makeMockEntityEntry({
            entity_id: 'light.1',
            area_id: 'area1',
            domain: 'light',
          }),
          'light.disabled': makeMockEntityEntry({
            entity_id: 'light.disabled',
            area_id: 'area1',
            domain: 'light',
            disabled_by: 'user',
          }),
          'switch.1': makeMockEntityEntry({
            entity_id: 'switch.1',
            area_id: 'area1',
            domain: 'switch',
          }),
        },
      });

      const lights = getEntitiesByAreaAndDomain(hass, 'area1', 'light');
      expect(lights.length).to.equal(1);
      expect(lights[0]!.entity_id).to.equal('light.1');
    });
  });

  describe('IT-201 Integration / Immutability', () => {
    it('IT-201: getFloors() is pure — equal data, and hass is never mutated', () => {
      const hass = makeMockHass();
      // The real contract is purity, not reference identity: `not.toBe` only
      // says the selector allocates, which proves nothing about mutation.
      // Snapshot the source BEFORE the calls, and compare after.
      const sourceBefore = JSON.parse(JSON.stringify(hass.floors));
      const sourceKeyOrder = Object.keys(hass.floors ?? {});

      const floors1 = getFloors(hass);
      const floors2 = getFloors(hass);

      expect(floors1).toEqual(floors2);
      // getFloors sorts; `.sort()` mutates its receiver, so a selector that
      // sorted `hass.floors` in place instead of a fresh array would be caught
      // by these two — which is what "no mutation" actually means here.
      expect(hass.floors).toEqual(sourceBefore);
      expect(Object.keys(hass.floors ?? {})).toEqual(sourceKeyOrder);
    });

    it('IT-203: getFloors → getAreasByFloor → getEntitiesByArea resolves the whole hierarchy', () => {
      const hass = makeMockHass({
        floors: {
          ground: makeMockFloor({floor_id: 'ground', name: 'Ground', level: 0}),
          first: makeMockFloor({floor_id: 'first', name: 'First', level: 1}),
        },
        areas: {
          kitchen: makeMockArea({
            area_id: 'kitchen',
            name: 'Kitchen',
            floor_id: 'ground',
          }),
          garage: makeMockArea({
            area_id: 'garage',
            name: 'Garage',
            floor_id: 'ground',
          }),
          bedroom: makeMockArea({
            area_id: 'bedroom',
            name: 'Bedroom',
            floor_id: 'first',
          }),
        },
        entities: {
          'light.kitchen': makeMockEntityEntry({
            entity_id: 'light.kitchen',
            area_id: 'kitchen',
            domain: 'light',
          }),
          'switch.kettle': makeMockEntityEntry({
            entity_id: 'switch.kettle',
            area_id: 'kitchen',
            domain: 'switch',
          }),
          'cover.garage': makeMockEntityEntry({
            entity_id: 'cover.garage',
            area_id: 'garage',
            domain: 'cover',
          }),
          'light.bedroom': makeMockEntityEntry({
            entity_id: 'light.bedroom',
            area_id: 'bedroom',
            domain: 'light',
          }),
        },
      });

      const floors = getFloors(hass);
      expect(floors.map((f) => f.floor_id)).toEqual(['ground', 'first']);

      const groundAreas = getAreasByFloor(hass, 'ground');
      expect(groundAreas.map((a) => a.area_id).sort()).toEqual([
        'garage',
        'kitchen',
      ]);

      const kitchenEntities = getEntitiesByArea(hass, 'kitchen');
      expect(kitchenEntities.map((e) => e.entity_id).sort()).toEqual([
        'light.kitchen',
        'switch.kettle',
      ]);

      // The chain must not leak across branches of the hierarchy.
      const firstAreas = getAreasByFloor(hass, 'first');
      expect(firstAreas.map((a) => a.area_id)).toEqual(['bedroom']);
      expect(
        getEntitiesByArea(hass, 'bedroom').map((e) => e.entity_id)
      ).toEqual(['light.bedroom']);
      expect(getEntitiesByArea(hass, 'garage').map((e) => e.entity_id)).toEqual(
        ['cover.garage']
      );
    });
  });
});

describe('TC-CEC-U-10: null registry is silent', () => {
  it('TC-CEC-U-10: getAreas and getAreaById write nothing to the console without hass.areas', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const spies = (['warn', 'error', 'log', 'info', 'debug'] as const).map(
      (m) => vi.spyOn(console, m).mockImplementation(() => {})
    );
    const hass = {...makeMockHass(), areas: undefined} as unknown as ReturnType<
      typeof makeMockHass
    >;
    for (let i = 0; i < 100; i++) {
      expect(getAreas(hass)).toEqual([]);
      expect(getAreaById(hass, 'x')).toBeUndefined();
    }
    expect(spies.every((s) => s.mock.calls.length === 0)).toBe(true);
    spies.forEach((s) => s.mockRestore());
    const dir = path.resolve(__dirname, '../../src/selectors');
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.ts'))) {
      expect(fs.readFileSync(path.join(dir, f), 'utf8'), f).not.toMatch(
        /console\./
      );
    }
  });
});
