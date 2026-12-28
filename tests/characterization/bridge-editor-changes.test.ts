// @vitest-environment happy-dom
/** What the bridge editor shows and writes: on the workbench config, on the fields it leaves out, and on none. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  type Config,
  FIELDS,
  controls,
  cut,
  everyChange,
  open,
} from './editor-page.js';
import {cards, setUpPage, settle} from './workbench-page.js';

const [, bridge] = cards.find(([id]) => id === 'bridge')!;

/** Sliders with and without their bounds, a cycle told by its states, an old text list, a stove without a threshold. */
const BRIDGE_REST: Config = {
  type: 'custom:sci-fi-bridge',
  automations: {
    items: [
      {entity: 'input_number.a', name: 'Bare', type: 'slider'},
      {
        entity: 'input_number.b',
        name: 'Bounded',
        type: 'slider',
        min: 5,
        max: 50,
        step: 3,
        unit: 'min',
      },
    ],
  },
  appliances: {
    cycles: [
      {
        entity: 'sensor.washer',
        name: 'Washer',
        running_states: ['Running', 'Rinsing'],
      },
      {entity: 'sensor.dryer', name: 'Dryer', running_states: 'Running'},
    ],
  },
  stove: {
    pellet_quantity: 'sensor.q',
    pellet_stock: 'counter.s',
    status: 'sensor.st',
  },
};

beforeEach(setUpPage);

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('what the bridge editor writes', () => {
  it('on the workbench config', async () => {
    expect(
      await everyChange(bridge, cut(bridge.config) as Config)
    ).toMatchSnapshot();
  });

  it('on the fields the workbench config leaves out', async () => {
    expect(await everyChange(bridge, BRIDGE_REST)).toMatchSnapshot();
  });

  it('the entities offered in each list, by domain', async () => {
    const domains = [
      'automation',
      'binary_sensor',
      'counter',
      'cover',
      'input_boolean',
      'input_button',
      'input_number',
      'light',
      'lock',
      'number',
      'person',
      'script',
      'sensor',
      'switch',
    ];
    const states = Object.fromEntries(
      domains.map((domain) => [
        `${domain}.one`,
        {entity_id: `${domain}.one`, state: 'on', attributes: {}},
      ])
    );
    const editor = await open(bridge, bridge.config, []);
    editor.hass = {...(editor.hass as object), states};
    await settle();
    const offered = controls(editor, FIELDS)
      .filter(
        (field) =>
          Array.isArray(field.items) &&
          field.items.some(
            (item: unknown) =>
              typeof (item as Config | null)?.entity_id === 'string'
          )
      )
      .map(
        (field) =>
          `${String(field.label)}: ${(field.items as Config[]).map((item) => String(item.entity_id).split('.')[0]).join(', ')}`
      );
    expect(offered).toMatchSnapshot();
  });

  it('on a config that holds only its type', async () => {
    expect(
      await everyChange(bridge, {type: bridge.config.type})
    ).toMatchSnapshot();
  });
});
