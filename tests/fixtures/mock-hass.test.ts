import {beforeEach, describe, expect, it} from 'vitest';

import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from './mock-hass.js';

describe('mock-hass factories', () => {
  it('makeMockFloor creates a floor', () => {
    const floor = makeMockFloor({name: 'Test'});
    expect(floor.name).to.equal('Test');
    expect(floor.floor_id).to.equal('ground');
  });

  it('makeMockArea creates an area', () => {
    const area = makeMockArea({area_id: 'test_area'});
    expect(area.area_id).to.equal('test_area');
    expect(area.floor_id).to.equal('ground');
  });

  it('makeMockEntityEntry creates an entity entry', () => {
    const entry = makeMockEntityEntry({domain: 'climate'});
    expect(entry.domain).to.equal('climate');
    expect(entry.entity_id).to.equal('light.salon');
  });

  it('makeMockEntity creates an entity state', () => {
    const state = makeMockEntity({state: 'on'});
    expect(state.state).to.equal('on');
  });

  it.each([
    ['binary_sensor.serrure', 'locked'],
    ['climate.salon', 'on'],
    ['vacuum.robot', 'on'],
  ])(
    'makeMockHass refuses %s in state %s, which Home Assistant never gives',
    (entity_id, state) => {
      const states = {[entity_id]: makeMockEntity({entity_id, state})};
      expect(() => makeMockHass({states})).to.throw(`${entity_id}: ${state}`);
      expect(
        makeMockHass({states, allowImpossibleStates: true}).states
      ).to.equal(states);
    }
  );

  it('makeMockHass creates a complete mock HomeAssistant object', () => {
    const hass = makeMockHass();
    expect(hass.floors).to.have.property('ground');
    expect(hass.areas).to.have.property('living_room');
    expect(hass.entities).to.have.property('light.salon');
    expect(hass.states).to.have.property('light.salon');
    expect(hass.locale.language).to.equal('fr');
  });
});
