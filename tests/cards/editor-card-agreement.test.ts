// @vitest-environment happy-dom
/** An editor shows what its card shows, for the same configuration, and writes what the card reads. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {
  makeMockArea,
  makeMockEntity,
  makeMockEntityEntry,
  makeMockFloor,
  makeMockHass,
} from '../fixtures/mock-hass.js';

const state = (
  entity_id: string,
  value: string,
  attributes: Record<string, unknown> = {}
) => makeMockEntity({entity_id, state: value, attributes});
const houseOf = (...entities: ReturnType<typeof state>[]) =>
  makeMockHass({
    states: Object.fromEntries(entities.map((e) => [e.entity_id, e])),
  });

async function mount(
  tag: string,
  config: Record<string, unknown>,
  hass = makeMockHass()
): Promise<any> {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag.replace('-editor', '')}`, ...config});
  el.hass = hass;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

/** The configurations an editor sends. */
function sentBy(editor: any): any[] {
  const sent: any[] = [];
  editor.addEventListener('config-changed', (e: CustomEvent) =>
    sent.push(e.detail.config)
  );
  return sent;
}

const update = (
  field: Element | null | undefined,
  value: unknown,
  id = field?.getAttribute('element-id') ?? ''
) =>
  field!.dispatchEvent(
    new CustomEvent('input-update', {
      bubbles: true,
      composed: true,
      detail: {id, kind: field!.getAttribute('kind') ?? '', value},
    })
  );
const find = (el: any, selector: string): any =>
  el.shadowRoot.querySelector(selector);
const all = (el: any, selector: string): any[] => [
  ...el.shadowRoot.querySelectorAll(selector),
];

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('plugs editor, sensors of a device', () => {
  const sensors = {
    'sensor.day': {show: true, name: 'Day', power: false},
    'sensor.watts': {show: true, name: 'Watts', power: true},
    'sensor.month': {show: true, name: 'Month', power: false},
    'sensor.year': {show: true, name: 'Year'},
  };
  const open = async () => {
    const editor = await mount('sci-fi-plugs-editor', {
      devices: [{device_id: 'd', entity_id: 'switch.tv', sensors}],
    });
    return {editor, sent: sentBy(editor)};
  };

  it('replaces the energy sensor of the field alone, in its place', async () => {
    const {editor, sent} = await open();
    update(find(editor, '[element-id="energy_sensor"]'), 'sensor.week');
    expect(Object.keys(sent[0].devices[0].sensors)).toEqual([
      'sensor.week',
      'sensor.watts',
      'sensor.month',
      'sensor.year',
    ]);
    expect(sent[0].devices[0].sensors['sensor.week'].power).toBe(false);
    editor.setConfig(sent[0]);
    await editor.updateComplete;
    expect(find(editor, '[element-id="energy_sensor"]').value).toBe(
      'sensor.week'
    );
  });

  it('removes the energy sensor of the field alone when it is cleared', async () => {
    const {editor, sent} = await open();
    update(find(editor, '[element-id="energy_sensor"]'), '');
    expect(Object.keys(sent[0].devices[0].sensors)).toEqual([
      'sensor.watts',
      'sensor.month',
      'sensor.year',
    ]);
  });

  it('keeps one entry when the sensor chosen was already another one of the plug', async () => {
    const {editor, sent} = await open();
    update(find(editor, '[element-id="energy_sensor"]'), 'sensor.month');
    expect(Object.keys(sent[0].devices[0].sensors)).toEqual([
      'sensor.month',
      'sensor.watts',
      'sensor.year',
    ]);
  });
});

describe('hexa-tiles editor, entity of a tile', () => {
  const hass = houseOf(
    state('cover.gate', 'open'),
    state('lock.door', 'locked'),
    state('light.lamp', 'on'),
    state('media_player.tv', 'on')
  );
  const entityField = (editor: any) =>
    find(editor, 'sf-editor-dropdown-entity[element-id="entity"]');

  it('offers every entity and every domain of the house, and no domain it has not', async () => {
    const editor = await mount(
      'sci-fi-hexa-tiles-editor',
      {
        tiles: [
          {standalone: true, entity: 'cover.gate'},
          {standalone: false, entity_kind: 'light'},
        ],
      },
      hass
    );
    expect(
      entityField(editor)
        .items.map((e: any) => e.entity_id)
        .sort()
    ).toEqual(['cover.gate', 'light.lamp', 'lock.door', 'media_player.tv']);
    expect(find(editor, '[element-id="entity_kind"]').items).toEqual([
      'cover',
      'light',
      'lock',
      'media_player',
    ]);
  });

  it.each([
    [{entity: 'cover.gate'}, true],
    [{entity: 'cover.gate', standalone: false, entity_kind: 'light'}, false],
    [{entity_kind: 'light'}, false],
    [{standalone: true, entity: 'cover.gate'}, true],
    [{standalone: true, entity_kind: 'light'}, false],
  ])('reads %o as the card does', async (tile, standalone) => {
    const editor = await mount(
      'sci-fi-hexa-tiles-editor',
      {tiles: [tile]},
      hass
    );
    expect(entityField(editor) !== null).toBe(standalone);
    const card = await mount(
      'sci-fi-hexa-tiles',
      {tiles: [{...tile, state_on: ['open']}]},
      hass
    );
    // The gate is open and no light is: the tile is lit when it stands for the gate.
    expect(find(card, '.hexa-tile').getAttribute('data-active')).toBe(
      String(standalone)
    );
  });
});

describe('hexa-tiles, a tile that counts a domain', () => {
  const hass = houseOf(
    state('cover.gate', 'open', {friendly_name: 'Gate', icon: 'mdi:gate'}),
    state('light.lamp', 'on')
  );

  it.each([
    {entity_kind: 'light'},
    {standalone: false, entity: 'cover.gate', entity_kind: 'light'},
  ])(
    'names %o after its domain, not after an entity it does not stand for',
    async (tile) => {
      const card = await mount('sci-fi-hexa-tiles', {tiles: [tile]}, hass);
      expect(find(card, '.tile-label').textContent).toBe('light');
      expect(find(card, '.hexa-tile').getAttribute('aria-label')).toBe('light');
      expect(all(card, '.hexa-content sf-icon').pop().icon).toBe(
        'mdi:lightbulb'
      );
    }
  );

  it('becomes standalone on the switch, and lets the user choose its entity', async () => {
    const editor = await mount(
      'sci-fi-hexa-tiles-editor',
      {
        tiles: [
          {standalone: false, entity_kind: 'light', name: 'A'},
          {entity: 'light.lamp'},
        ],
      },
      hass
    );
    const sent = sentBy(editor);
    find(editor, 'sf-editor-accordion sf-toggle-switch').dispatchEvent(
      new CustomEvent('sf-toggle-change', {detail: {checked: true}})
    );
    await editor.updateComplete;
    expect(sent[0].tiles).toEqual([
      {standalone: true, name: 'A'},
      {entity: 'light.lamp'},
    ]);
    expect(
      find(editor, 'sf-editor-dropdown-entity[element-id="entity"]')
    ).not.toBeNull();
  });
});

describe('climates editor, header', () => {
  it.each([
    {},
    {header: {message_winter_state: 'Cold'}},
    {header: {display: true}},
  ])('reads the switch of %o as the card does', async (config) => {
    const card = await mount('sci-fi-climates', config);
    const editor = await mount('sci-fi-climates-editor', config);
    expect(find(editor, 'sf-toggle-switch').checked).toBe(
      find(card, '.header .action') !== null
    );
  });
});

describe('the entities an editor leaves out', () => {
  it.each([
    ['sci-fi-lights-editor', 'ignored_entities'],
    ['sci-fi-climates-editor', 'entities_to_exclude'],
  ])('%s takes out the one whose button is pressed', async (tag, key) => {
    const editor = await mount(tag, {
      [key]: ['x.first', 'x.second', 'x.third'],
    });
    const sent = sentBy(editor);
    const field = find(editor, `sf-editor-multi-entity[element-id="${key}"]`);
    all(field, '.chip-delete')[1].click();
    expect(sent.map((config) => config[key])).toEqual([['x.first', 'x.third']]);
  });
});

describe('a menu that clears', () => {
  const open = async (field: any) => {
    field.shadowRoot.querySelector('input').click();
    await field.updateComplete;
    return field.shadowRoot.querySelector('.clear-item');
  };
  const clear = async (editor: any, field: any) => {
    (await open(field)).dispatchEvent(new MouseEvent('mousedown'));
    await editor.updateComplete;
    await field.updateComplete;
  };

  it('is not offered on a value the card needs', async () => {
    const bridge = await mount('sci-fi-bridge-editor', {
      stove: {
        pellet_quantity: 'sensor.a',
        pellet_stock: 'counter.b',
        status: 'sensor.c',
      },
      vehicle: {power_sensor: 'sensor.d'},
    });
    const needed = all(bridge, 'sf-editor-dropdown-entity').filter((f) =>
      ['sensor.a', 'counter.b', 'sensor.c', 'sensor.d'].includes(f.value)
    );
    expect(needed).toHaveLength(4);
    const plugs = await mount('sci-fi-plugs-editor', {
      devices: [{device_id: 'd', entity_id: 'switch.tv'}],
    });
    for (const field of [...needed, find(plugs, '[kind="plug-switch"]')])
      expect(await open(field)).toBeNull();
  });

  it('leaves the first floor of the lights empty when the house changes next', async () => {
    const hass = makeMockHass({
      floors: {f: makeMockFloor({floor_id: 'f', name: 'F', level: 0})},
      areas: {a: makeMockArea({area_id: 'a', name: 'A', floor_id: 'f'})},
      entities: {
        'light.lamp': makeMockEntityEntry({
          entity_id: 'light.lamp',
          domain: 'light',
          area_id: 'a',
        }),
      },
      states: {'light.lamp': state('light.lamp', 'on')},
    });
    const editor = await mount(
      'sci-fi-lights-editor',
      {first_floor_to_render: 'f'},
      hass
    );
    const sent = sentBy(editor);
    await clear(editor, find(editor, '[element-id="first_floor_to_render"]'));
    editor.hass = {...hass};
    await editor.updateComplete;
    await Promise.resolve();
    expect(sent).toHaveLength(1);
    expect('first_floor_to_render' in sent[0]).toBe(false);
  });

  it.each([
    [
      'sci-fi-water-management-editor',
      {default_icon: 'mdi:water'},
      '[element-id="default_icon"]',
      'mdi:water',
    ],
    [
      'sci-fi-bridge-editor',
      {
        stove: {
          icon: 'sci:stove',
          pellet_quantity: '',
          pellet_stock: '',
          status: '',
        },
      },
      'sf-editor-dropdown-icon',
      'sci:stove',
    ],
  ])(
    'shows the default of %s again when it was written in full',
    async (tag, config, selector, icon) => {
      const editor = await mount(tag, config);
      const sent = sentBy(editor);
      await clear(editor, find(editor, selector));
      expect(JSON.stringify(sent[0])).not.toContain(icon);
      expect(find(editor, selector).value).toBe(icon);
      expect(await open(find(editor, selector))).toBeNull();
    }
  );

  it('shows the default icon of a climates state again when it was written in full', async () => {
    const editor = await mount('sci-fi-climates-editor', {
      state_icons: {heat: 'sci:radiator-heat'},
    });
    all(editor, '.row')
      .find((row) => row.querySelector('[element-id="heat"]'))
      .querySelector('.edit-btn')
      .click();
    await editor.updateComplete;
    const field = find(editor, '.editor sf-editor-dropdown-icon');
    await clear(editor, field);
    expect(field.value).toBe('sci:radiator-heat');
  });
});

describe('bridge editor, configurations the card accepts', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

  it.each([
    {access: {}},
    {automations: {}},
    {appliances: {}},
    {actions: {}},
    {alerts: {}},
    {persons: null},
  ])('opens on %o', async (config) => {
    const card = await mount('sci-fi-bridge', config);
    expect(find(card, '.sf-error-card')).toBeNull();
    const editor = await mount('sci-fi-bridge-editor', config);
    expect(find(editor, '[role="alert"]')).toBeNull();
    expect(all(editor, 'sf-editor-accordion').length).toBeGreaterThan(5);
  });

  it('shows an entry without a name as an empty field', async () => {
    const editor = await mount('sci-fi-bridge-editor', {
      access: {items: [{entity: 'cover.gate'}]},
    });
    const names = all(editor, '.list-row sf-editor-input').map(
      (i) => i.shadowRoot.querySelector('input').value
    );
    expect(names.length).toBeGreaterThan(0);
    expect(names).not.toContain('undefined');
  });

  it('says so, and logs why, when a configuration cannot be shown', async () => {
    const editor = await mount('sci-fi-lights-editor', {
      custom_entities: {'light.lamp': {}},
    });
    editor.renderEditor = () => {
      throw new Error('broken');
    };
    editor.requestUpdate();
    await editor.updateComplete;
    expect(find(editor, '[role="alert"]').textContent).toBe(
      "Cet éditeur ne peut pas afficher la configuration. Utilisez l'éditeur de code."
    );
    expect(vi.mocked(console.error).mock.calls[0]![1]).toEqual(
      new Error('broken')
    );
  });
});

describe('vacuum editor, actions', () => {
  const hass = houseOf(
    state('vacuum.bot', 'docked', {
      fan_speed: 'quiet',
      fan_speed_list: ['quiet', 'max'],
    })
  );
  const shown = (card: any) => ({
    buttons: all(card, '.actions .default sf-button').length,
    fan: find(card, 'sf-dropdown') !== null,
  });
  const checked = (editor: any) =>
    all(editor, 'sf-toggle-switch').map((t) => t.checked);

  it('reads an action the configuration does not name as shown, like the card', async () => {
    const vacuums = [{entity: 'vacuum.bot'}];
    expect(shown(await mount('sci-fi-vacuum', {vacuums}, hass))).toEqual({
      buttons: 4,
      fan: true,
    });
    expect(
      checked(await mount('sci-fi-vacuum-editor', {vacuums}, hass))
    ).toEqual([true, true, true, true, true]);
  });

  it('reads an action set to false as hidden, the fan speed included', async () => {
    const vacuums = [
      {entity: 'vacuum.bot', start: false, set_fan_speed: false},
    ];
    expect(shown(await mount('sci-fi-vacuum', {vacuums}, hass))).toEqual({
      buttons: 3,
      fan: false,
    });
    expect(
      checked(await mount('sci-fi-vacuum-editor', {vacuums}, hass))
    ).toEqual([false, true, true, true, false]);
  });
});

describe('climates, defaults of the states', () => {
  const DEFAULTS = [
    ['heat', 'sci:radiator-heat', '#ff7f50'],
    ['off', 'sci:radiator-off', '#6c757d'],
    ['auto', 'sci:radiator-auto', '#669cd2'],
  ] as const;
  const radiator = async (
    mode: string,
    config: Record<string, unknown> = {}
  ) => {
    const hass = makeMockHass({
      floors: {f: makeMockFloor({floor_id: 'f', name: 'F', level: 0})},
      areas: {a: makeMockArea({area_id: 'a', name: 'A', floor_id: 'f'})},
      entities: {
        'climate.r': makeMockEntityEntry({
          entity_id: 'climate.r',
          domain: 'climate',
          area_id: 'a',
        }),
      },
      states: {
        'climate.r': state('climate.r', mode, {
          hvac_modes: ['off', 'heat', 'auto', 'dry'],
          temperature: 20,
        }),
      },
    });
    const card = await mount('sci-fi-climates', config, hass);
    const el = find(card, 'sf-radiator');
    return {icon: el.__stateIcon(mode), color: el.__stateColor(mode)};
  };

  it.each(DEFAULTS)(
    '%s shows its documented icon and colour on the card and in the editor',
    async (mode, icon, color) => {
      expect(await radiator(mode)).toEqual({icon, color});
      const editor = await mount('sci-fi-climates-editor', {});
      const row = all(editor, 'sf-editor-dropdown-icon[disabled]').find(
        (i) => i.value === icon
      );
      expect(row.getAttribute('style')).toContain(color);
    }
  );

  it('puts the configuration first, and gives a state without default the look of off', async () => {
    const config = {
      state_icons: {off: 'mdi:sleep'},
      state_colors: {heat: '#111111', off: ''},
    };
    expect(await radiator('heat', config)).toEqual({
      icon: 'sci:radiator-heat',
      color: '#111111',
    });
    expect(await radiator('dry', config)).toEqual({
      icon: 'mdi:sleep',
      color: '#6c757d',
    });
  });
});

describe('an emptied field', () => {
  it('gives a hexa tile its own name back and leaves the configuration', async () => {
    const hass = houseOf(
      state('light.lamp', 'on', {friendly_name: 'Lamp', icon: 'mdi:lamp'})
    );
    const blank = {
      entity: 'light.lamp',
      standalone: true,
      name: '',
      active_icon: '',
    };
    const card = await mount(
      'sci-fi-hexa-tiles',
      {header_message: '', tiles: [blank]},
      hass
    );
    expect(find(card, '.tile-label').textContent).toBe('Lamp');
    expect(all(card, '.hexa-content sf-icon').pop().icon).toBe('mdi:lamp');
    expect(find(card, '.header-message').textContent).not.toBe('');

    const editor = await mount(
      'sci-fi-hexa-tiles-editor',
      {tiles: [{...blank, name: 'Old'}]},
      hass
    );
    const sent = sentBy(editor);
    update(all(editor, '[element-id="name"]')[0], '');
    expect('name' in sent[0].tiles[0]).toBe(false);
    expect(sent[0].tiles[0].standalone).toBe(true);
  });

  it('gives a light and the header their own names back', async () => {
    const hass = makeMockHass({
      floors: {f: makeMockFloor({floor_id: 'f', name: 'F', level: 0})},
      areas: {a: makeMockArea({area_id: 'a', name: 'A', floor_id: 'f'})},
      entities: {
        'light.lamp': makeMockEntityEntry({
          entity_id: 'light.lamp',
          domain: 'light',
          area_id: 'a',
        }),
      },
      states: {
        'light.lamp': state('light.lamp', 'on', {friendly_name: 'Lamp'}),
      },
    });
    const custom_entities = {
      'light.lamp': {name: '', icon_on: '', icon_off: ''},
    };
    const card = await mount(
      'sci-fi-lights',
      {header_message: '', default_icon_on: '', custom_entities},
      hass
    );
    const light = find(card, '.light-btn');
    expect(light.getAttribute('title')).toBe('Lamp');
    expect(light.querySelector('sf-icon').icon).toBe(
      'mdi:lightbulb-on-outline'
    );
    expect(card.shadowRoot.textContent).toContain('Lumières');

    const editor = await mount(
      'sci-fi-lights-editor',
      {header_message: 'Old', first_floor_to_render: 'f'},
      hass
    );
    const sent = sentBy(editor);
    update(find(editor, '[element-id="header_message"]'), '');
    expect('header_message' in sent.pop()).toBe(false);
  });

  it('gives a plug its own name back and leaves the configuration', async () => {
    const hass = houseOf(state('switch.tv', 'on', {friendly_name: 'TV'}));
    const card = await mount(
      'sci-fi-plugs',
      {
        devices: [
          {device_id: 'd', entity_id: 'switch.tv', name: '', active_icon: ''},
        ],
      },
      hass
    );
    expect(card.shadowRoot.textContent).toContain('TV');

    const editor = await mount(
      'sci-fi-plugs-editor',
      {devices: [{device_id: 'd', entity_id: 'switch.tv', name: 'Old'}]},
      hass
    );
    const sent = sentBy(editor);
    update(find(editor, '[element-id="name"]'), '');
    expect(sent[0].devices[0]).toEqual({
      device_id: 'd',
      entity_id: 'switch.tv',
    });
  });

  it.each([
    [
      'sci-fi-tv',
      {entity: 'media_player.tv', name: ''},
      '.header-text',
      houseOf(state('media_player.tv', 'on')),
    ],
    [
      'sci-fi-water-management',
      {header_message: ''},
      '.header',
      makeMockHass(),
    ],
  ])('gives %s its own title back', async (tag, config, selector, hass) => {
    const card = await mount(tag, config, hass);
    const without: Record<string, unknown> = {...config};
    delete without[Object.keys(config).pop()!];
    const plain = await mount(tag, without, hass);
    const title =
      find(plain, selector)?.textContent.trim() ?? plain.shadowRoot.textContent;
    expect(title).not.toBe('');
    expect(
      find(card, selector)?.textContent.trim() ?? card.shadowRoot.textContent
    ).toBe(title);
  });

  it.each([
    [
      'weather',
      {
        weather_entity: 'weather.home',
        alert: {entity_id: 'sensor.alert', state_red: 'red'},
      },
      'state_red',
      (c: any) => c.alert,
      {entity_id: 'sensor.alert'},
    ],
    [
      'climates',
      {header: {display: true, message_winter_state: 'Cold'}},
      'message_winter_state',
      (c: any) => c.header,
      {display: true},
    ],
    [
      'vacuum',
      {
        vacuums: [
          {
            entity: 'vacuum.bot',
            sensors: {battery: 'sensor.b', map: 'camera.m'},
          },
        ],
      },
      'battery',
      (c: any) => c.vacuums[0].sensors,
      {map: 'camera.m'},
    ],
    [
      'stove',
      {
        entity: 'climate.s',
        sensors: {sensor_power: 'sensor.p', sensor_pressure: 'sensor.q'},
      },
      'sensor_pressure',
      (c: any) => c.sensors,
      {sensor_power: 'sensor.p'},
    ],
    [
      'stove',
      {entity: 'climate.s', pellet_cost: 'input_number.c'},
      'pellet_cost',
      (c: any) => c,
      {type: 'custom:sci-fi-stove', entity: 'climate.s'},
    ],
    [
      'vehicles',
      {vehicles: [{id: 'v', name: 'V', mileage: 'sensor.m'}]},
      'mileage',
      (c: any) => c.vehicles[0],
      {id: 'v', name: 'V'},
    ],
    [
      'weather',
      {weather_entity: 'weather.home', chart_first_kind_to_render: 'wind'},
      'chart_first_kind_to_render',
      (c: any) => c,
      {type: 'custom:sci-fi-weather', weather_entity: 'weather.home'},
    ],
  ])(
    'leaves the configuration of the %s card',
    async (card, config, field, read, left) => {
      const editor = await mount(`sci-fi-${card}-editor`, config);
      const sent = sentBy(editor);
      update(find(editor, `[element-id="${field}"]`), '');
      expect(read(sent[0])).toEqual(left);
    }
  );

  it('gives a bridge door its icon back, and the vehicle the name of its sensor', async () => {
    const hass = houseOf(
      state('cover.gate', 'open'),
      state('sensor.car', 'on', {friendly_name: 'Car'})
    );
    const card = await mount(
      'sci-fi-bridge',
      {
        access: {items: [{entity: 'cover.gate', name: 'Gate', icon: ''}]},
        vehicle: {power_sensor: 'sensor.car', name: ''},
      },
      hass
    );
    const [access, vehicle] = [
      find(card, 'sf-bridge-access'),
      find(card, 'sf-bridge-vehicle'),
    ];
    await Promise.all([access.updateComplete, vehicle.updateComplete]);
    expect(find(access, '.access-icon-wrap sf-icon').getAttribute('icon')).toBe(
      'mdi:garage'
    );
    expect(vehicle.shadowRoot.textContent).toContain('Car');
  });

  it('gives a weather alert of the hexa tiles its own words back', async () => {
    const weather = {
      activate: true,
      weather_alert_entity: 'sensor.alert',
      state_yellow: '',
      state_orange: '',
      state_red: '',
    };
    for (const [word, level] of [
      ['Jaune', 'yellow'],
      ['Orange', 'orange'],
      ['Rouge', 'red'],
    ]) {
      const card = await mount(
        'sci-fi-hexa-tiles',
        {weather},
        houseOf(state('sensor.alert', word!))
      );
      expect(find(card, '.weather-alert')?.getAttribute('data-level')).toBe(
        level
      );
    }
  });

  it('sends the default command of a vacuum shortcut', async () => {
    const hass = houseOf(state('vacuum.bot', 'docked'));
    const callService = vi.fn().mockResolvedValue(undefined);
    const shortcuts = {
      service: 'vacuum.send_command',
      command: '',
      description: [{name: 'Room', segments: [1]}],
    };
    const card = await mount(
      'sci-fi-vacuum',
      {vacuums: [{entity: 'vacuum.bot', shortcuts}]},
      {...hass, callService} as any
    );
    card._callShortcut(card.config.vacuums[0], 0);
    expect(callService.mock.calls[0]![2].command).toBe('app_segment_clean');
  });

  it('gives a bridge section and its actions their own icons and names back', async () => {
    const hass = houseOf(state('script.gate', 'off'));
    const actions = {
      icon: '',
      items: [{entity: 'script.gate', name: '', icon: '', color: ''}],
    };
    const card = await mount('sci-fi-bridge', {actions}, hass);
    const section = find(card, 'sf-bridge-actions');
    await section.updateComplete;
    expect(section.shadowRoot.textContent).toContain('gate');
    const icons = all(section, '[icon]').map((i) => i.getAttribute('icon'));
    expect(icons).toEqual(
      expect.arrayContaining(['mdi:lightning-bolt', 'mdi:play'])
    );
  });
});
