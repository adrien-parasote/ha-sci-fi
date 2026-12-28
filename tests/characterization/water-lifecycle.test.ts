// @vitest-environment happy-dom
/** The water card taken off the page and put back, and what stays drawn when its floors or its hass go. */
import {type Mock, afterEach, beforeEach, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';
import {type Card, all, setUpPage, settle} from './workbench-page.js';

let ask: Mock<(message: unknown) => Promise<unknown>>;

/** A house with one switch on each floor. */
function home(...floors: string[]): unknown {
  const byFloor = <T>(make: (floor: string, level: number) => [string, T]) =>
    Object.fromEntries(floors.map(make));
  return {
    ...makeMockHass({
      language: 'en',
      floors: byFloor((id, level) => [
        id,
        makeMockFloor({floor_id: id, name: id, level}),
      ]),
      areas: byFloor((id) => [id, makeMockArea({area_id: id, floor_id: id})]),
      entities: byFloor((id) => [
        `switch.${id}`,
        makeMockEntityEntry({
          entity_id: `switch.${id}`,
          area_id: id,
          labels: ['water'],
        }),
      ]),
      states: byFloor((id) => [
        `switch.${id}`,
        makeMockEntity({entity_id: `switch.${id}`, state: 'on'}),
      ]),
    }),
    callWS: ask,
  };
}

async function open(hass: unknown): Promise<Card> {
  const el = document.createElement('sci-fi-water-management') as Card;
  el.setConfig({type: 'custom:sci-fi-water-management'});
  el.hass = hass;
  document.body.appendChild(el);
  await settle();
  return el;
}

beforeEach(async () => {
  await setUpPage();
  ask = vi.fn(() => Promise.resolve({}));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('asks nothing more when it returns to the page with its history read', async () => {
  const el = await open(home('low'));
  expect(ask).toHaveBeenCalledTimes(1);
  el.remove();
  document.body.appendChild(el);
  await settle();
  expect(ask).toHaveBeenCalledTimes(1);
});

it('keeps the button of a floor when the one before it leaves', async () => {
  const el = await open(home('low', 'high'));
  const high = all(el, '.floor-hexa')[1];
  el.hass = home('high');
  await settle();
  expect(all(el, '.floor-hexa')).toHaveLength(1);
  expect(all(el, '.floor-hexa')[0]).toBe(high);
});

it('asks nothing and complains of nothing for a refresh pressed as hass goes', async () => {
  const el = await open(home('low'));
  vi.mocked(console.warn).mockClear();
  el.hass = undefined;
  all(el, '.floor-sync-btn')[0]!.click();
  await settle();
  expect(ask).toHaveBeenCalledTimes(1);
  expect(console.warn).not.toHaveBeenCalled();
});
