// @vitest-environment happy-dom
/** The Mode of a radiator, chosen with the keyboard alone. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../../src/cards/climates/sf-radiator.js';

import {makeMockEntity} from '../../fixtures/mock-hass.js';
import {focused, press, settle} from '../../helpers/keyboard.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the Mode button of a radiator', () => {
  it('opens on its first choice, chooses the second with Enter, and leaves without choosing on Escape', async () => {
    const radiator = Object.assign(document.createElement('sf-radiator'), {
      climateEntity: makeMockEntity({
        entity_id: 'climate.salon',
        state: 'heat',
        attributes: {
          friendly_name: 'Salon',
          temperature: 20,
          current_temperature: 19,
          hvac_modes: ['off', 'heat', 'cool', 'auto'],
          preset_modes: ['eco'],
        },
      }),
    });
    const sent: unknown[] = [];
    radiator.addEventListener('change-hvac-mode', (e) =>
      sent.push((e as CustomEvent).detail)
    );
    document.body.append(radiator);
    await settle();

    const mode = radiator.shadowRoot!.querySelectorAll(
      'sf-button-card-select'
    )[1]!.shadowRoot!;
    const button = mode.querySelector('.btn') as HTMLElement;
    const list = mode.querySelector('.items[role="menu"]')!;
    const items = () => [...mode.querySelectorAll('.item[role="menuitem"]')];
    const isOpen = () => [
      button.getAttribute('aria-expanded'),
      list.classList.contains('hide'),
    ];

    button.focus();
    await press('Enter');
    expect(isOpen()).toEqual(['true', false]);
    expect(items()).toHaveLength(3);
    expect(focused()).toBe(items()[0]);

    await press('ArrowDown');
    expect(focused()).toBe(items()[1]);
    await press('Enter');
    expect(sent).toEqual([{id: 'climate.salon', mode: 'cool'}]);
    expect(isOpen()).toEqual(['false', true]);
    expect(focused()).toBe(button);

    await press('Enter');
    expect(focused()).toBe(items()[0]);
    await press('Escape');
    expect(isOpen()).toEqual(['false', true]);
    expect(focused()).toBe(button);
    expect(sent).toHaveLength(1);
  });
});
