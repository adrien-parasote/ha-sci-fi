// @vitest-environment happy-dom
/** A card that shows floors, areas or devices repaints when their registry changes and no state does. */
import {afterEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import type {HomeAssistantExt} from '../../src/types/ha.js';
import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';

const states = {
  'light.salon': makeMockEntity({entity_id: 'light.salon', state: 'on'}),
  'climate.salon': makeMockEntity({
    entity_id: 'climate.salon',
    state: 'heat',
    attributes: {current_temperature: 20},
  }),
  'switch.pump': makeMockEntity({entity_id: 'switch.pump', state: 'off'}),
};
const entities = {
  'light.salon': makeMockEntityEntry({
    entity_id: 'light.salon',
    area_id: 'salon',
    domain: 'light',
  }),
  'climate.salon': makeMockEntityEntry({
    entity_id: 'climate.salon',
    area_id: 'salon',
    domain: 'climate',
  }),
  'switch.pump': makeMockEntityEntry({
    entity_id: 'switch.pump',
    area_id: 'salon',
    domain: 'switch',
    labels: ['water'],
  }),
};
const areas = {
  salon: makeMockArea({area_id: 'salon', name: 'Salon', floor_id: 'rdc'}),
};
const floorNamed = (name: string) => ({
  rdc: makeMockFloor({floor_id: 'rdc', name, level: 0}),
});
const deviceOf = (model: string) =>
  ({
    plug: {id: 'plug', area_id: 'salon', model, manufacturer: 'Nous'},
  }) as unknown as HomeAssistantExt['devices'];

const HASS: HomeAssistantExt = {
  ...makeMockHass({states, entities, areas, floors: floorNamed('Old floor')}),
  devices: deviceOf('Old model'),
};

async function mount(
  tag: string,
  config: Record<string, unknown>,
  hass: HomeAssistantExt
): Promise<any> {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag}`, ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await settle(el);
  return el;
}

async function settle(el: any): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
}

const text = (el: any): string => el.shadowRoot.textContent;

describe('cards and the registries of Home Assistant', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(['sci-fi-lights', 'sci-fi-climates', 'sci-fi-water-management'])(
    '%s shows the new name of its floor',
    async (tag) => {
      const el = await mount(tag, {}, HASS);
      expect(text(el)).toContain('Old floor');
      el.hass = {...HASS, floors: floorNamed('New floor')};
      await settle(el);
      expect(text(el)).toContain('New floor');
    }
  );

  it.each(['sci-fi-lights', 'sci-fi-climates'])(
    '%s shows the new name of its room',
    async (tag) => {
      const el = await mount(tag, {}, HASS);
      expect(text(el)).toContain('Salon');
      el.hass = {...HASS, areas: {salon: {...areas.salon, name: 'Lounge'}}};
      await settle(el);
      expect(text(el)).toContain('Lounge');
    }
  );

  it('sci-fi-climates leaves a floor that was removed', async () => {
    const el = await mount('sci-fi-climates', {}, HASS);
    const upstairs = makeMockFloor({
      floor_id: 'etage',
      name: 'Upstairs',
      level: 1,
    });
    el.hass = {
      ...HASS,
      floors: {etage: upstairs},
      areas: {salon: {...areas.salon, floor_id: 'etage'}},
    };
    await settle(el);
    expect(text(el)).toContain('Upstairs');
    expect(el.shadowRoot.querySelector('sf-radiator')).not.toBeNull();
  });

  it('sci-fi-lights shows its floors when they arrive after the states', async () => {
    const el = await mount('sci-fi-lights', {}, {...HASS, floors: {}});
    expect(text(el)).not.toContain('Old floor');
    el.hass = HASS;
    await settle(el);
    expect(text(el)).toContain('Old floor');
  });

  it('sci-fi-plugs shows the new model of its device', async () => {
    const devices = [
      {device_id: 'plug', entity_id: 'switch.pump', name: 'Plug'},
    ];
    const el = await mount('sci-fi-plugs', {devices}, HASS);
    expect(text(el)).toContain('Old model');
    el.hass = {...HASS, devices: deviceOf('New model')};
    await settle(el);
    expect(text(el)).toContain('New model');
  });

  it('a card that reads no registry does not repaint for one', async () => {
    const el = await mount('sci-fi-stove', {entity: 'climate.salon'}, HASS);
    const render = vi.spyOn(el, 'renderCard');
    el.hass = {...HASS, floors: floorNamed('New floor')};
    await settle(el);
    expect(render).not.toHaveBeenCalled();
  });
});

describe('sci-fi-water-management and the registry of entities', () => {
  afterEach(() => document.body.replaceChildren());

  it('asks for the history on its first display, with no floor configured', async () => {
    const callWS = vi
      .fn<(message: {type: string}) => Promise<unknown>>()
      .mockResolvedValue({});
    await mount('sci-fi-water-management', {}, {
      ...HASS,
      callWS,
    } as unknown as HomeAssistantExt);
    expect(callWS).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'history/history_during_period',
        entity_ids: ['switch.pump'],
      })
    );
  });

  it('takes the label and the area of the device when the entity has none', async () => {
    const pump = {
      ...entities['switch.pump'],
      labels: [],
      area_id: null,
      device_id: 'plug',
    };
    const devices = {
      plug: {...HASS.devices.plug!, labels: ['water'], area_id: 'salon'},
    };
    const el = await mount(
      'sci-fi-water-management',
      {},
      {...HASS, entities: {'switch.pump': pump}, devices}
    );
    expect(el.entityIds).toEqual(['switch.pump']);
    el.hass = {
      ...HASS,
      entities: {'switch.pump': pump},
      devices: {plug: {...devices.plug, area_id: null}},
    };
    await settle(el);
    expect(el.entityIds).toEqual([]);
  });

  it('drops an equipment whose label was removed, without asking for the registries', async () => {
    const callWS = vi
      .fn<(message: {type: string}) => Promise<unknown[]>>()
      .mockResolvedValue([]);
    const hass = {...HASS, callWS} as unknown as HomeAssistantExt;
    const el = await mount('sci-fi-water-management', {}, hass);
    expect(el.shadowRoot.querySelector('.entities-section')).not.toBeNull();
    el.hass = {
      ...hass,
      entities: {
        ...entities,
        'switch.pump': {...entities['switch.pump'], labels: []},
      },
    };
    await settle(el);
    expect(el.shadowRoot.querySelector('.entities-section')).toBeNull();
    expect(
      callWS.mock.calls.filter(([message]) =>
        message.type.startsWith('config/')
      )
    ).toEqual([]);
  });
});

describe('the floor shown while the registries arrive one by one', () => {
  afterEach(() => document.body.replaceChildren());

  const floors = {
    rdc: makeMockFloor({floor_id: 'rdc', name: 'Ground', level: 0}),
    up: makeMockFloor({floor_id: 'up', name: 'Upstairs', level: 1}),
  };
  const rooms = {
    hall: makeMockArea({area_id: 'hall', name: 'Hall', floor_id: 'rdc'}),
    salon: {...areas.salon, floor_id: 'up'},
  };
  const bare = {...HASS, floors: {}, areas: {}, entities: {}};
  const deliveries: Array<[string, HomeAssistantExt[]]> = [
    [
      'rooms last',
      [
        {...bare, entities},
        {...bare, entities, floors},
      ],
    ],
    [
      'entities last',
      [
        {...bare, floors},
        {...bare, floors, areas: rooms},
      ],
    ],
  ];
  const selection = (el: any) => [
    el._activeFloorId ?? el._active_floor_id,
    el._activeAreaId ?? el._active_area_id,
  ];

  it.each(
    deliveries.flatMap(
      ([order, steps]) =>
        [
          ['sci-fi-lights', order, steps],
          ['sci-fi-climates', order, steps],
        ] as const
    )
  )(
    '%s ends on the room that holds something, %s',
    async (tag, _order, steps) => {
      const el = await mount(tag, {}, bare);
      for (const step of steps) {
        el.hass = step;
        await settle(el);
      }
      el.hass = {...HASS, floors, areas: rooms};
      await settle(el);
      expect(selection(el)).toEqual(['up', 'salon']);
    }
  );

  it('sci-fi-lights goes back to the room of its configuration', async () => {
    const all = {
      ...rooms,
      attic: makeMockArea({area_id: 'attic', name: 'Attic', floor_id: 'up'}),
    };
    const el = await mount(
      'sci-fi-lights',
      {first_floor_to_render: 'up', first_area_to_render: 'attic'},
      {...bare, floors}
    );
    el.hass = {...HASS, floors, areas: all};
    await settle(el);
    expect(selection(el)).toEqual(['up', 'attic']);
  });

  it.each(['sci-fi-lights', 'sci-fi-climates'])(
    '%s keeps the floor the user picked on a later change',
    async (tag) => {
      const el = await mount(tag, {}, {...HASS, floors, areas: rooms});
      if (tag === 'sci-fi-lights') el._selectFloor('rdc');
      else el._active_floor_id = 'rdc';
      await settle(el);
      el.hass = {...HASS, floors: {...floors}, areas: rooms};
      await settle(el);
      expect(selection(el)[0]).toBe('rdc');
    }
  );
});
