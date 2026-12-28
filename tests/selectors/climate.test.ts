import {beforeEach, describe, expect, it} from 'vitest';

import {
  getClimateEntities,
  getClimateEntitiesExcluding,
  isClimateOn,
} from '../../src/selectors/climate.js';
import {
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../fixtures/mock-hass.js';

describe('climate selectors', () => {
  it('getClimateEntities returns only enabled climate entities', () => {
    const hass = makeMockHass({
      entities: {
        'climate.salon': makeMockEntityEntry({
          entity_id: 'climate.salon',
          domain: 'climate',
        }),
        'climate.disabled': makeMockEntityEntry({
          entity_id: 'climate.disabled',
          domain: 'climate',
          disabled_by: 'user',
        }),
        'light.salon': makeMockEntityEntry({
          entity_id: 'light.salon',
          domain: 'light',
        }),
      },
    });

    const climates = getClimateEntities(hass);
    expect(climates.length).to.equal(1);
    expect(climates[0]!.entity_id).to.equal('climate.salon');
  });

  it('getClimateEntities returns empty array if no entities exist', () => {
    const hass = makeMockHass();
    delete (hass as unknown as any).entities; // simulate missing entities
    expect(getClimateEntities(hass)).to.deep.equal([]);
  });

  it('getClimateEntitiesExcluding filters out specified IDs', () => {
    const hass = makeMockHass({
      entities: {
        'climate.salon': makeMockEntityEntry({
          entity_id: 'climate.salon',
          domain: 'climate',
        }),
        'climate.cuisine': makeMockEntityEntry({
          entity_id: 'climate.cuisine',
          domain: 'climate',
        }),
      },
    });

    const climates = getClimateEntitiesExcluding(hass, ['climate.cuisine']);
    expect(climates.length).to.equal(1);
    expect(climates[0]!.entity_id).to.equal('climate.salon');
  });

  it('isClimateOn returns true if not off', () => {
    const hass = makeMockHass({
      states: {
        'climate.heat': makeMockEntity({
          entity_id: 'climate.heat',
          state: 'heat',
        }),
        'climate.off': makeMockEntity({entity_id: 'climate.off', state: 'off'}),
      },
    });

    expect(isClimateOn(hass, 'climate.heat')).to.be.true;
    expect(isClimateOn(hass, 'climate.off')).to.be.false;
    expect(isClimateOn(hass, 'climate.unknown')).to.be.false;
  });
});
