// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/cards/climates/sf-radiator.js';

import {entity, mount} from './fixture.js';

const HALF = {min_temp: 7, max_temp: 30, target_temp_step: 0.5};

async function wheelOf(attributes: Record<string, unknown>, state = 'heat') {
  const el = await mount('sf-radiator', {
    climateEntity: entity('climate.a', state, attributes),
  });
  const sent = vi.fn();
  el.addEventListener('change-temperature', (e: CustomEvent) =>
    sent(e.detail.temperature)
  );
  const wheel = el.shadowRoot.querySelector('sf-wheel');
  await wheel.updateComplete;
  return {
    wheel,
    sent,
    shown: () =>
      wheel.shadowRoot.querySelector('.slider-item.show').textContent.trim(),
    press: (way: 'up' | 'down') =>
      wheel.shadowRoot
        .querySelector(`sf-button.${way}`)
        .dispatchEvent(new CustomEvent('button-click')),
  };
}

describe('radiator temperature wheel', () => {
  afterEach(() => document.body.replaceChildren());

  it('o1 shows a half-degree setpoint and moves one step from it', async () => {
    const w = await wheelOf({...HALF, temperature: 19.5});
    expect(w.shown()).toBe('19.5°C');
    w.press('up');
    w.press('down');
    expect(w.sent.mock.calls).toEqual([[20], [19]]);
  });

  it('o1 shows a setpoint that is off the step grid and moves to its neighbours', async () => {
    const w = await wheelOf({min_temp: 7, max_temp: 30, temperature: 19.5});
    expect(w.shown()).toBe('19.5°C');
    w.press('up');
    w.press('down');
    expect(w.sent.mock.calls).toEqual([[20], [19]]);
  });

  it('o1 reads the minimum the same way for the items and the selection', async () => {
    expect((await wheelOf({temperature: 20})).shown()).toBe('20°C');
    expect(
      (await wheelOf({min_temp: 0, max_temp: 30, temperature: 20})).shown()
    ).toBe('20°C');
  });

  it('o1 keeps the thermostat range past fifty half-degree steps', async () => {
    const w = await wheelOf({
      min_temp: 5,
      max_temp: 35,
      target_temp_step: 0.5,
      temperature: 34.5,
    });
    expect(w.shown()).toBe('34.5°C');
    w.press('up');
    expect(w.sent.mock.calls).toEqual([[35]]);
  });

  it.each([
    [
      'a long 0.1° range',
      {min_temp: 45, max_temp: 95, target_temp_step: 0.1, temperature: 68},
      [[68.1], [67.9]],
    ],
    [
      'a zero step',
      {min_temp: 45, max_temp: 95, target_temp_step: 0, temperature: 68},
      [[69], [67]],
    ],
    [
      'a missing minimum',
      {max_temp: 95, target_temp_step: 1, temperature: 68},
      [[69], [67]],
    ],
    ['a setpoint above the range', {...HALF, temperature: 33}, [[30]]],
    ['a setpoint below the range', {...HALF, temperature: 4}, [[7]]],
  ])(
    'o1 stays next to the setpoint and inside the bounds with %s',
    async (_label, attributes, expected) => {
      const w = await wheelOf(attributes);
      w.press('up');
      w.press('down');
      expect(w.sent.mock.calls).toEqual(expected);
    }
  );

  it('o1 never jumps from one end of the range to the other', async () => {
    const top = await wheelOf({...HALF, temperature: 30});
    top.press('up');
    expect(top.sent).not.toHaveBeenCalled();
    top.press('down');
    expect(top.sent.mock.calls).toEqual([[29.5]]);
    const bottom = await wheelOf({...HALF, temperature: 7});
    bottom.press('down');
    expect(bottom.sent).not.toHaveBeenCalled();
  });

  it('o1 shows no temperature and is disabled without a setpoint', async () => {
    const w = await wheelOf({...HALF, temperature: null});
    expect(w.shown()).toBe('--');
    expect(w.wheel.disabled).toBe(true);
    expect((await wheelOf({...HALF, temperature: 20})).wheel.disabled).toBe(
      false
    );
  });
});
