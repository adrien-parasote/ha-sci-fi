// @vitest-environment happy-dom
/** What the water card computes: the log of an open accordion, and one list of its equipment. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../../src/sci-fi.js';

import {NO_HISTORY} from '../../../src/cards/water/water-history.js';
import {
  renderWaterLog,
  visibleLogs,
} from '../../../src/cards/water/water-log.js';
import {findWaterEntities} from '../../../src/cards/water/water-selection.js';
import type {HomeAssistantExt} from '../../../src/types/ha.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../../fixtures/mock-hass.js';

// Same functions, watched: the card imports them, a spy on the card would not see the calls.
vi.mock('../../../src/cards/water/water-log.js', {spy: true});
vi.mock('../../../src/cards/water/water-selection.js', {spy: true});

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const FLOORS = ['f0', 'f1', 'f2'];

function makeHass(device_id: string | null = null): HomeAssistantExt {
  const entry = (id: string, floor: string) => [
    id,
    makeMockEntityEntry({
      entity_id: id,
      device_id,
      area_id: `a-${floor}`,
      domain: 'switch',
      labels: ['water'],
    }),
  ];
  const hass = makeMockHass({
    floors: Object.fromEntries(
      FLOORS.map((f, level) => [
        f,
        makeMockFloor({floor_id: f, name: f, level}),
      ])
    ),
    areas: Object.fromEntries(
      FLOORS.map((f) => [
        `a-${f}`,
        makeMockArea({area_id: `a-${f}`, floor_id: f}),
      ])
    ),
    entities: Object.fromEntries(FLOORS.map((f) => entry(`switch.${f}`, f))),
    states: Object.fromEntries(
      FLOORS.map((f) => [
        `switch.${f}`,
        makeMockEntity({entity_id: `switch.${f}`, state: 'off'}),
      ])
    ),
  });
  const at = (hour: number) => Date.UTC(2026, 11, 27, hour) / 1000;
  const callWS = vi.fn().mockResolvedValue({
    'switch.f0': [
      {s: 'on', lu: at(8)},
      {s: 'off', lu: at(11)},
      {s: 'on', lu: at(9)},
    ],
  });
  return {...hass, callWS} as unknown as HomeAssistantExt;
}

async function mount(hass = makeHass(), config = {}): Promise<any> {
  const el = document.createElement('sci-fi-water-management') as any;
  el.setConfig({type: 'custom:sci-fi-water-management', ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await settle();
  await el.updateComplete;
  return el;
}

describe('sci-fi-water-management', () => {
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['the automations', null],
    ['a device', 'pump'],
  ])(
    'renders the log of %s only while the accordion is open',
    async (_, device) => {
      const el = await mount(makeHass(device));
      const logs = vi.mocked(renderWaterLog);
      logs.mockClear();
      el.requestUpdate();
      await el.updateComplete;
      expect(logs).not.toHaveBeenCalled();
      expect(el.shadowRoot.querySelector('.log-console')).toBeNull();

      const toggle = (open: boolean) =>
        el.shadowRoot
          .querySelector('sf-editor-accordion')
          .dispatchEvent(
            new CustomEvent('sf-accordion-toggle', {detail: {open}})
          );
      toggle(true);
      await el.updateComplete;
      expect(el.shadowRoot.querySelectorAll('.log-entry')).toHaveLength(3);
      toggle(false);
      await el.updateComplete;
      expect(el.shadowRoot.querySelector('.log-console')).toBeNull();
    }
  );

  it('orders the history once, newest first, when it arrives', async () => {
    const el = await mount();
    const hours = () =>
      el._rawLogs.map((l: {when: string}) => l.when.slice(11, 13));
    expect(hours()).toEqual(['11', '09', '08']);
    expect(
      visibleLogs({
        hass: el.hass,
        history: {...NO_HISTORY, logs: el._rawLogs},
        entityIds: ['switch.f0'],
        filter: 'all',
      })
    ).toEqual(el._rawLogs);
  });

  it('asks for the history once when it is displayed', async () => {
    const hass = makeHass();
    await mount(hass);
    expect((hass as any).callWS).toHaveBeenCalledTimes(1);
  });

  it('lists its equipment once per update, whatever the floors, and not at all to decide whether to repaint', async () => {
    const el = await mount();
    const find = vi.mocked(findWaterEntities);
    find.mockClear();
    el.hass = {
      ...el.hass,
      states: {
        ...el.hass.states,
        'sensor.other': makeMockEntity({entity_id: 'sensor.other', state: '1'}),
      },
    };
    await el.updateComplete;
    expect(find).not.toHaveBeenCalled();
    el.hass = {
      ...el.hass,
      states: {
        ...el.hass.states,
        'switch.f1': makeMockEntity({entity_id: 'switch.f1', state: 'on'}),
      },
    };
    await el.updateComplete;
    expect(find).toHaveBeenCalledTimes(1);
  });

  it.each([{}, {first_floor_to_render: 'f0'}])(
    'follows a new label in its configuration %o',
    async (config) => {
      const el = await mount(makeHass(), config);
      expect(el.entityIds).toEqual(['switch.f0']);
      el.setConfig({
        type: 'custom:sci-fi-water-management',
        filter_label: 'garden',
        ...config,
      });
      await el.updateComplete;
      expect(el.shadowRoot.querySelector('.entities-section')).toBeNull();
      expect(el.entityIds).toEqual([]);
    }
  );

  it('waits for hass with a first floor configured', async () => {
    const el = document.createElement('sci-fi-water-management') as any;
    el.setConfig({
      type: 'custom:sci-fi-water-management',
      first_floor_to_render: 'f0',
    });
    document.body.appendChild(el);
    await el.updateComplete;
    el.hass = makeHass();
    await settle();
    expect(el.entityIds).toEqual(['switch.f0']);
  });
});
