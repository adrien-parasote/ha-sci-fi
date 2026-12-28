import {describe, expect, it} from 'vitest';

import type {SciFiBridgeConfig} from '../../../../src/cards/bridge/config.js';
import {
  addEntry,
  changeEntry,
  disableSection,
  enableSection,
  patchEntry,
  patchSection,
  removeEntry,
} from '../../../../src/cards/bridge/editor/config-edits.js';

const EMPTY: SciFiBridgeConfig = {type: 'custom:sci-fi-bridge'};
const GATE = {entity: 'cover.gate', name: 'Gate'};
const DOOR = {entity: 'cover.door', name: 'Door'};
const SMOKE = {entity: 'binary_sensor.smoke', name: 'Hall'};
const HOUSE: SciFiBridgeConfig = {
  ...EMPTY,
  alerts: {icon: 'mdi:bell', smoke: [SMOKE], toggles: [SMOKE]},
  access: {icon: 'mdi:gate', items: [GATE, DOOR]},
  appliances: {
    cycles: [{...SMOKE, icon: 'mdi:fan'}],
    consumables: [{...SMOKE, ok_when: 'on'}],
  },
};

describe('sections of the bridge config', () => {
  it('enables a section with the value given, and disables it without a trace', () => {
    const enabled = enableSection(EMPTY, 'access', {items: []});
    expect(enabled).toStrictEqual({...EMPTY, access: {items: []}});
    expect(disableSection(enabled, 'access')).toStrictEqual(EMPTY);
  });

  it('patches the keys named and keeps the others, a key put at undefined included', () => {
    expect(
      patchSection(HOUSE, 'alerts', {smoke_switch: undefined}).alerts
    ).toStrictEqual({...HOUSE.alerts, smoke_switch: undefined});
  });
});

describe('lists of the bridge config', () => {
  it('adds an entry at the end, and starts a list that is not there', () => {
    expect(addEntry(HOUSE, 'access', 'items', SMOKE).access).toStrictEqual({
      icon: 'mdi:gate',
      items: [GATE, DOOR, SMOKE],
    });
    expect(
      addEntry({...EMPTY, alerts: {}}, 'alerts', 'smoke', SMOKE).alerts
    ).toStrictEqual({smoke: [SMOKE]});
  });

  it('changes the entry of that rank alone', () => {
    expect(
      patchEntry(HOUSE, 'access', 'items', 1, {name: 'Back'}).access?.items
    ).toStrictEqual([GATE, {...DOOR, name: 'Back'}]);
    expect(
      changeEntry(HOUSE, 'access', 'items', 0, () => SMOKE).access?.items
    ).toStrictEqual([SMOKE, DOOR]);
  });

  it('gives up an optional list once emptied, and keeps a required one as an empty list', () => {
    expect(removeEntry(HOUSE, 'alerts', 'smoke', 0).alerts).toStrictEqual({
      ...HOUSE.alerts,
      smoke: undefined,
    });
    expect(removeEntry(HOUSE, 'alerts', 'toggles', 0).alerts).toStrictEqual({
      ...HOUSE.alerts,
      toggles: undefined,
    });
    expect(
      removeEntry(HOUSE, 'appliances', 'consumables', 0).appliances
    ).toStrictEqual({...HOUSE.appliances, consumables: undefined});
    expect(
      removeEntry(HOUSE, 'appliances', 'cycles', 0).appliances?.cycles
    ).toStrictEqual([]);
    expect(
      removeEntry(HOUSE, 'access', 'items', 0).access?.items
    ).toStrictEqual([DOOR]);
  });

  it('leaves the config it is given as it was', () => {
    const before = structuredClone(HOUSE);
    disableSection(HOUSE, 'alerts');
    patchSection(HOUSE, 'alerts', {icon: 'mdi:fire'});
    addEntry(HOUSE, 'access', 'items', SMOKE);
    removeEntry(HOUSE, 'access', 'items', 0);
    patchEntry(HOUSE, 'access', 'items', 0, {name: ''});
    expect(HOUSE).toStrictEqual(before);
  });
});
