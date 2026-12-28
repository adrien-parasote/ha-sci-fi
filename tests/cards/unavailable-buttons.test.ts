// @vitest-environment happy-dom
/** The buttons of a device that cannot answer: announced as unavailable, skipped by Tab, and silent. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../src/cards/plugs/sci-fi-plugs.js';
import '../../src/cards/tv/sci-fi-tv.js';

import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {nameOf, press, tabStops} from '../helpers/keyboard.js';
import {mountCard} from '../helpers/two-floors.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the sources of a TV that is not on', () => {
  it.each(['off', 'unavailable', 'unknown'])(
    'are disabled while it is %s',
    async (state) => {
      const callService = vi.fn().mockResolvedValue({});
      const hass = makeMockHass({
        callService,
        states: {
          'media_player.tv': makeMockEntity({
            entity_id: 'media_player.tv',
            state,
          }),
        },
      });
      const card = await mountCard('sci-fi-tv', hass, {
        entity: 'media_player.tv',
        sources: ['HDMI 1', 'Netflix'],
      });
      const sources = [
        ...card.shadowRoot!.querySelectorAll<HTMLButtonElement>(
          'button.source-hexa'
        ),
      ];
      expect(sources.map((s) => s.disabled)).toEqual([true, true]);
      expect(tabStops(card).filter((b) => b.matches('.source-hexa'))).toEqual(
        []
      );

      sources[1]!.click();
      sources[1]!.focus();
      await press('Enter');
      expect(callService).not.toHaveBeenCalled();
    }
  );
});

describe('the buttons of a plug that cannot answer', () => {
  it.each(['unavailable', 'unknown'])(
    'are disabled while it is %s, and the other plugs stay within reach',
    async (state) => {
      const callService = vi.fn().mockResolvedValue({});
      const hass = makeMockHass({
        callService,
        states: {
          'switch.lamp': makeMockEntity({entity_id: 'switch.lamp', state}),
          'switch.heater': makeMockEntity({
            entity_id: 'switch.heater',
            state: 'on',
          }),
          'switch.lock': makeMockEntity({
            entity_id: 'switch.lock',
            state: 'on',
          }),
          'select.memory': makeMockEntity({
            entity_id: 'select.memory',
            state: 'last',
            attributes: {options: ['last', 'off']},
          }),
        },
      });
      const card = await mountCard('sci-fi-plugs', hass, {
        devices: [
          {
            device_id: 'lamp',
            entity_id: 'switch.lamp',
            name: 'Lamp',
            sensors: {
              'select.memory': {show: true, name: 'Memory'},
              'switch.lock': {show: true, name: 'Child lock'},
            },
          },
          {device_id: 'heater', entity_id: 'switch.heater', name: 'Heater'},
        ],
      });
      const buttons = [
        ...card.shadowRoot!.querySelectorAll(
          'sf-button-card, sf-button-card-select'
        ),
      ].map((host) =>
        host.shadowRoot!.querySelector<HTMLButtonElement>('.btn')!
      );
      expect(buttons.map((b) => b.disabled)).toEqual([true, true]);
      expect(tabStops(card).map(nameOf)).toEqual([
        'Précédent',
        'Lamp',
        'Heater',
        'Suivant',
      ]);

      for (const button of buttons) {
        button.click();
        button.focus();
        await press('Enter');
      }
      expect(callService).not.toHaveBeenCalled();
    }
  );
});
