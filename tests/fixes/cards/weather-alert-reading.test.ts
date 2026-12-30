// @vitest-environment happy-dom
import {afterEach, describe, expect, it} from 'vitest';

import '../../../src/cards/weather/sci-fi-weather.js';

import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

type Card = HTMLElement & {
  setConfig(config: unknown): void;
  hass: unknown;
  updateComplete: Promise<boolean>;
};

/** The alert badges of the card: the level and the text of each. */
async function badges(
  state: string,
  attributes: Record<string, unknown>,
  names: Record<string, string> = {}
): Promise<string[]> {
  const el = document.createElement('sci-fi-weather') as Card;
  el.setConfig({
    type: 'custom:sci-fi-weather',
    weather_entity: 'weather.home',
    alert: {entity_id: 'sensor.alert', ...names},
  });
  el.hass = makeMockHass({
    states: {
      'weather.home': makeMockEntity({
        entity_id: 'weather.home',
        state: 'sunny',
      }),
      'sensor.alert': makeMockEntity({
        entity_id: 'sensor.alert',
        state,
        attributes,
      }),
    },
  });
  document.body.appendChild(el);
  await el.updateComplete;
  return [...el.shadowRoot!.querySelectorAll('.alerts .alert')].map(
    (badge) => `${badge.className}: ${badge.textContent!.trim()}`
  );
}

describe('O3: the weather card reads an alert as the hexa-tiles card does', () => {
  afterEach(() => document.body.replaceChildren());

  it('ignores case and outer spaces, one badge per phenomenon', async () => {
    const names = {state_yellow: 'Low', state_red: ' HIGH '};
    expect(
      await badges('high', {wind: ' low', storm: 'High', snow: 'x'}, names)
    ).toEqual(['alert yellow: wind', 'alert red: storm']);
  });

  it('knows the French levels when none is configured', async () => {
    expect(
      await badges('Orange', {canicule: 'Orange', vent: 'Jaune', neige: 'Vert'})
    ).toEqual(['alert orange: canicule', 'alert yellow: vent']);
  });

  it('shows the state when no phenomenon matches', async () => {
    expect(await badges('Rouge', {friendly_name: 'Vigilance'})).toEqual([
      'alert red: Rouge',
    ]);
  });

  it.each(['vert', ' VERT ', 'unavailable'])(
    'shows nothing when the state is %j',
    async (state) => {
      expect(await badges(state, {canicule: 'Jaune'})).toEqual([]);
    }
  );
});
