// @vitest-environment happy-dom
/** The cards browsed with the keyboard alone. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../src/cards/climates/sci-fi-climates.js';
import '../../src/cards/lights/sci-fi-lights.js';
import '../../src/cards/plugs/sci-fi-plugs.js';
import '../../src/cards/vacuum/sci-fi-vacuum.js';
import '../../src/cards/water/sci-fi-water-management.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {focused, nameOf, press, tabStops, tabTo} from '../helpers/keyboard.js';
import {mountCard, twoFloors} from '../helpers/two-floors.js';

const current = (card: HTMLElement): string[] =>
  tabStops(card)
    .filter((b) => b.hasAttribute('aria-current'))
    .map((b) => `${nameOf(b)}=${b.getAttribute('aria-current')}`);

afterEach(() => {
  document.body.replaceChildren();
});

describe('floors and rooms', () => {
  it('climates: Tab reaches a floor, Enter chooses it, and it alone is marked as current with its room', async () => {
    const card = await mountCard(
      'sci-fi-climates',
      twoFloors('climate', 'heat', {temperature: 20, current_temperature: 19})
    );
    expect(current(card)).toEqual(['Ground=true', 'Living room=true']);

    const floor = await tabTo(card, 'Up');
    await press('Enter');
    expect(
      card.shadowRoot!.querySelector('.floor-content')!.textContent
    ).toContain('Up');
    expect(current(card)).toEqual(['Up=true', 'Bedroom=true']);
    expect(focused()).toBe(floor);
  });

  it.each([
    [
      'lights',
      'sci-fi-lights',
      'light',
      ['Ground=true', 'Living room=true'],
      ['Up=true', 'Bedroom=true'],
    ],
    [
      'water',
      'sci-fi-water-management',
      'switch',
      ['Ground=true'],
      ['Up=true'],
    ],
  ])(
    '%s: Tab reaches a floor, Enter chooses it, and nothing else of its set is marked as current',
    async (_name, tag, domain, before, after) => {
      const card = await mountCard(tag, twoFloors(domain, 'on'));
      expect(current(card)).toEqual(before);

      const floor = await tabTo(card, 'Up');
      await press('Enter');
      expect(
        card.shadowRoot!.querySelector('.floor-content')!.textContent
      ).toContain('Up');
      expect(current(card)).toEqual(after);
      expect(focused()).toBe(floor);
    }
  );
});

describe('the devices of a card', () => {
  it('plugs: Tab reaches « next », Enter shows the next plug, and its button alone is marked as current', async () => {
    const plugs = ['Lamp', 'Television', 'Heater'].map((name) => ({
      device_id: name,
      entity_id: `switch.${name.toLowerCase()}`,
      name,
    }));
    const states = Object.fromEntries(
      plugs.map(({entity_id}) => [
        entity_id,
        makeMockEntity({entity_id, state: 'on'}),
      ])
    );
    const card = await mountCard('sci-fi-plugs', makeMockHass({states}), {
      devices: plugs,
    });
    expect(current(card)).toEqual(['Lamp=true']);

    const next = await tabTo(card, 'Suivant');
    await press('Enter');
    expect(card.shadowRoot!.querySelector('.header')!.textContent).toContain(
      'Television'
    );
    expect(current(card)).toEqual(['Television=true']);
    expect(focused()).toBe(next);
  });

  it('vacuums: Tab reaches « next », Space shows the second vacuum', async () => {
    const states = Object.fromEntries(
      ['Up', 'Down'].map((name) => {
        const entity_id = `vacuum.${name.toLowerCase()}`;
        return [
          entity_id,
          makeMockEntity({
            entity_id,
            state: 'docked',
            attributes: {friendly_name: name},
          }),
        ];
      })
    );
    const card = await mountCard('sci-fi-vacuum', makeMockHass({states}), {
      vacuums: [{entity: 'vacuum.up'}, {entity: 'vacuum.down'}],
    });
    const shown = () =>
      [...card.shadowRoot!.querySelectorAll('.devices .number div')].map(
        (dot) => dot.classList.contains('active')
      );
    expect(shown()).toEqual([true, false]);

    await tabTo(card, 'Suivant');
    await press(' ');
    expect(shown()).toEqual([false, true]);
  });
});
