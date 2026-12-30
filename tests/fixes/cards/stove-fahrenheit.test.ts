// @vitest-environment happy-dom
import {afterEach, beforeEach, expect, it, vi} from 'vitest';

import '../../../src/sci-fi.js';

import {
  type Raw,
  STOVE,
  home,
  open,
  stoveWith,
} from '../../characterization/stove-page.js';
import {all, setUpPage} from '../../characterization/workbench-page.js';

beforeEach(setUpPage);
afterEach(() => document.body.replaceChildren());

const parts = {config: {unit_system: {temperature: '°F'}}};

it('O1: offers the whole range of a stove in Fahrenheit, in its unit', async () => {
  const range = {min_temp: 45, max_temp: 95, temperature: 68};
  const el = await open({}, home(stoveWith(range), {parts}));
  const wheel = all(el, 'sf-wheel')[0] as unknown as Raw;
  expect(wheel.items).toEqual(
    Array.from({length: 51}, (_, i) => ({
      id: String(45 + i),
      text: `${45 + i}°F`,
    }))
  );
  expect(wheel.selectedId).toBe('68');
});

it.each([
  ['up', 68.6],
  ['down', 66.6],
])(
  'O1: goes %s from the asked temperature when the minimum is not whole',
  async (way, temperature) => {
    const service = vi.fn(() => Promise.resolve({}));
    const range = {min_temp: 44.6, max_temp: 95, temperature: 68};
    const el = await open({}, home(stoveWith(range), {parts, service}));
    const arrow = all(all(el, 'sf-wheel')[0]!, `sf-button.${way}`)[0]!;
    all(arrow, 'button, .btn, [role="button"]')[0]!.click();
    expect(service.mock.calls).toEqual([
      ['climate', 'set_temperature', {entity_id: STOVE, temperature}],
    ]);
  }
);
