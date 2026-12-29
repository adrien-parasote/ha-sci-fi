// @vitest-environment happy-dom
/** The control each domain gets in a row of the water card. */
import {render} from 'lit';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import {renderEntityRow} from '../../../src/cards/water/water-entity-row.js';
import {setLocale} from '../../../src/locales/localization.js';
import {makeMockEntity, makeMockHass} from '../../fixtures/mock-hass.js';

function row(
  entityId: string,
  state?: string,
  attributes: Record<string, unknown> = {}
) {
  const states =
    state === undefined
      ? {}
      : {[entityId]: makeMockEntity({entity_id: entityId, state, attributes})};
  const onRequest = vi.fn();
  const el = document.createElement('div');
  render(
    renderEntityRow({
      hass: makeMockHass({states, allowImpossibleStates: true}),
      entityId,
      defaultIcon: undefined,
      onRequest,
    }),
    el
  );
  return {
    onRequest,
    toggle: el.querySelector('sf-toggle-switch'),
    select: el.querySelector('select'),
    said: el.querySelector('.entity-state')?.textContent?.trim(),
  };
}

describe('O2: a row of the water card', () => {
  beforeEach(() => setLocale('en'));

  it.each([
    ['binary_sensor.leak', 'on', 'ACTIVE'],
    ['binary_sensor.leak', 'off', 'OFF'],
    ['binary_sensor.leak', 'unavailable', 'unavailable'],
    ['binary_sensor.leak', 'unknown', 'unknown'],
    ['binary_sensor.leak', undefined, 'Unknown'],
    ['input_number.limit', '12', '12'],
    ['counter.cycles', '3', '3'],
  ])('shows %s %s as %s, without a control', (id, state, said) => {
    const shown = row(id, state);
    expect(shown.said).toBe(said);
    expect(shown.toggle).toBeNull();
    expect(shown.select).toBeNull();
  });

  it('lists the options of an input_select, and asks its own domain for one', () => {
    const {select, toggle, onRequest} = row('input_select.season', 'dry', {
      options: ['dry', 'wet'],
    });
    expect(toggle).toBeNull();
    expect([...select!.options].map((option) => option.value)).toEqual([
      'dry',
      'wet',
    ]);
    select!.value = 'wet';
    select!.dispatchEvent(new Event('change'));
    expect(onRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        domain: 'input_select',
        service: 'select_option',
        data: {entity_id: 'input_select.season', option: 'wet'},
      })
    );
  });

  it.each(['switch.pump', 'input_boolean.guard', 'light.pool'])(
    'keeps the toggle of %s',
    (id) => {
      expect(row(id, 'on').toggle).not.toBeNull();
    }
  );
});
