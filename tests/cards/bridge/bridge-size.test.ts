// @vitest-environment happy-dom
/** The size the bridge announces follows what its sections draw. Heights measured in a browser, 400 px wide. */
import {describe, expect, it} from 'vitest';

import '../../../src/cards/bridge/sci-fi-bridge.js';

import {bridgeHeightPx} from '../../../src/cards/bridge/bridge-size.js';

const many = (count: number, extra: Record<string, unknown> = {}) =>
  Array.from({length: count}, (_, i) => ({
    entity: `light.l${i}`,
    name: `L${i}`,
    ...extra,
  }));

const size = (sections: Record<string, unknown>): number => {
  const el = document.createElement('sci-fi-bridge') as any;
  el.setConfig({type: 'custom:sci-fi-bridge', ...sections});
  return el.getCardSize();
};

const STOVE = {
  pellet_quantity: 'sensor.q',
  pellet_stock: 'sensor.s',
  status: 'sensor.t',
};
const CYCLE = {icon: 'mdi:washing-machine'};

describe('bridge card size', () => {
  it.each([
    ['nothing', {}, 34],
    ['a title', {title: 'Bridge'}, 75],
    ['4 persons', {persons: many(4)}, 156],
    ['8 persons', {persons: many(8)}, 220],
    ['4 smoke detectors', {alerts: {smoke: many(4)}}, 197],
    ['4 alert toggles', {alerts: {toggles: many(4)}}, 270],
    ['a smoke switch', {alerts: {smoke_switch: 'switch.s'}}, 143],
    ['3 accesses', {access: {items: many(3)}}, 270],
    ['5 automations', {automations: {items: many(5, {type: 'toggle'})}}, 313],
    ['a slider', {automations: {items: many(1, {type: 'slider'})}}, 167],
    ['6 cycles', {appliances: {cycles: many(6, CYCLE)}}, 348],
    ['a stove', {stove: STOVE}, 243],
    ['a vehicle', {vehicle: {power_sensor: 'sensor.p'}}, 153],
    ['8 actions', {actions: {items: many(8)}}, 329],
  ])('%s: the rows of 50 px it draws', (_, sections, drawn) => {
    // One row of tolerance: the estimate counts what repeats, not each border.
    expect(
      Math.abs(size(sections) - Math.ceil(drawn / 50))
    ).toBeLessThanOrEqual(drawn > 200 ? 1 : 0);
  });

  // The table of docs/specs/cards/bridge.md, to the pixel: 34 for the card, 72 for each section.
  it.each([
    ['a title', {title: 'Bridge'}, 34 + 41],
    ['6 persons', {persons: many(6)}, 34 + 72 + 100],
    ['smoke detectors', {alerts: {smoke: many(2)}}, 34 + 72 + 46],
    ['toggles', {alerts: {toggles: many(2)}}, 34 + 72 + 80],
    ['a smoke switch', {alerts: {smoke_switch: 'switch.s'}}, 34 + 72 + 35],
    ['occupancy', {alerts: {occupancy: 'binary_sensor.o'}}, 34 + 72 + 27],
    ['accesses', {access: {items: many(2)}}, 34 + 72 + 110],
    [
      'a toggle and a slider',
      {
        automations: {
          items: [...many(1, {type: 'toggle'}), ...many(1, {type: 'slider'})],
        },
      },
      34 + 72 + 98,
    ],
    ['4 cycles', {appliances: {cycles: many(4, CYCLE)}}, 34 + 72 + 242],
    [
      'consumables',
      {appliances: {cycles: [], consumables: many(2, {ok_when: 'on'})}},
      34 + 72 + 20,
    ],
    ['a stove', {stove: STOVE}, 34 + 72 + 137],
    ['a vehicle', {vehicle: {power_sensor: 'sensor.p'}}, 34 + 72 + 47],
    ['4 actions', {actions: {items: many(4)}}, 34 + 72 + 150],
    [
      'two sections',
      {stove: STOVE, vehicle: {power_sensor: 'sensor.p'}},
      34 + 72 + 137 + 72 + 47,
    ],
  ])('%s: the pixels of the spec', (_, sections, px) => {
    expect(
      bridgeHeightPx({type: 'custom:sci-fi-bridge', ...sections} as any)
    ).toBe(px);
  });

  it('answers 3 without a configuration', () => {
    expect((document.createElement('sci-fi-bridge') as any).getCardSize()).toBe(
      3
    );
  });
});
