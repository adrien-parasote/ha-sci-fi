// @vitest-environment happy-dom
/** The workbench shows a card on states Home Assistant can give: any other scenario proves nothing. */
import {describe, expect, it} from 'vitest';

import {CARDS} from '../../dev/cards/_registry.js';
import {MOCK_STATES} from '../../dev/modules/mock-data.js';
import {resolveScenario} from '../../dev/modules/mock-hass.js';
import {impossibleStates} from '../helpers/entity-states.js';

type States = Parameters<typeof impossibleStates>[0];

const scenarios = Object.values(
  CARDS as Record<string, {id: string; scenarios?: Record<string, States>}>
).flatMap(({id, scenarios: named}) =>
  Object.entries(named ?? {}).map(
    ([name, states]) => [`${id}: ${name}`, states] as const
  )
);

describe('workbench mock states', () => {
  it('the base states are possible', () => {
    expect(Object.keys(MOCK_STATES).length).toBeGreaterThan(20);
    expect(impossibleStates(MOCK_STATES as unknown as States)).toEqual([]);
  });

  it.each(scenarios)('the scenario %s is possible', (_name, states) => {
    expect(impossibleStates(resolveScenario(states) as States)).toEqual([]);
  });

  it('a wildcard scenario is checked on the entities it stands for', () => {
    const resolved = resolveScenario({
      '$match:light.*': {state: 'locked'},
    }) as States;
    expect(impossibleStates(resolved).length).toBeGreaterThan(1);
  });
});
