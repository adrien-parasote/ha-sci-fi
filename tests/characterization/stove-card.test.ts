// @vitest-environment happy-dom
/** What the stove card draws from the states of the stove, and when it draws it again. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Changes,
  FULL,
  type Raw,
  SENSORS,
  STOVE,
  configure,
  give,
  home,
  lines,
  now,
  open,
  stoveWith,
} from './stove-page.js';
import {type Card, all, drawn, setUpPage, text} from './workbench-page.js';

const MEASURES = '.temperatures > *';
const N_A = 'temperature off | mdi:thermometer mdi:help |';

/** The properties the card hands to a gauge. */
const gauge = (el: Card, tag: string): Raw[] =>
  all(el, tag).map((bar) => {
    const {text: label, val, max, threshold} = bar as unknown as Raw;
    return {label, val, threshold, ...(max === undefined ? {} : {max})};
  });
const cardText = (el: Card): string =>
  text(el.shadowRoot!.querySelector('ha-card'));
const measure = async (
  id: string,
  state: Raw | null,
  parts?: Raw
): Promise<string[]> =>
  lines(await open(FULL, home({[id]: state}, {parts})), MEASURES);

beforeEach(setUpPage);
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the whole stove card', () => {
  it('draws a stove with all its sensors', async () => {
    expect(drawn(await open())).toMatchSnapshot();
  });

  it('draws it in French', async () => {
    await setLocale('fr');
    const hass = home({'binary_sensor.door': {state: 'on'}}, {language: 'fr'});
    expect(drawn(await open(FULL, hass))).toMatchSnapshot();
  });

  it('draws a stove without a sensor', async () => {
    expect(drawn(await open({}))).toMatchSnapshot();
  });

  it('draws a stove whose sensors are all lost', async () => {
    const lost = Object.fromEntries(
      Object.keys(home().states as Raw).map((id) => [id, null])
    );
    const el = await open(FULL, home({...lost, [STOVE]: {}}));
    expect(drawn(el)).toMatchSnapshot();
  });

  it('draws a stove whose sensors read nothing', async () => {
    const silent = Object.fromEntries(
      Object.keys(home().states as Raw).map((id) => [
        id,
        {state: 'unavailable'},
      ])
    );
    expect(drawn(await open(FULL, home(silent)))).toMatchSnapshot();
  });

  it('names the stove, or says what it is', async () => {
    expect(lines(await open(), '.header')[0]).toContain('Pellet stove');
    const nameless = await open({}, home({[STOVE]: {attributes: {}}}));
    expect(lines(nameless, '.header')).toEqual(['header |  | Stove']);
  });

  it('hands the state of the stove to its picture', async () => {
    const el = await open({}, home(stoveWith({}, 'cool')));
    expect(all(el, 'sf-stove-image')[0]!.getAttribute('state')).toBe('cool');
  });

  it('says when the stove alone is lost', async () => {
    const el = await open(FULL, home({[STOVE]: null}));
    expect(cardText(el)).toBe('Stove entity not found: climate.stove');
  });

  it('says when nothing of what is configured is there', async () => {
    const el = await open(FULL, {...home(), states: {}});
    expect(cardText(el)).toContain(
      'Entity not found: climate.stove, counter.bags, input_number.cost, … (+20)'
    );
  });
});

describe('the stove card is drawn again', () => {
  const NEW: Changes = {
    [STOVE]: {state: 'off'},
    'counter.bags': {state: '1'},
    'input_number.cost': {state: '1'},
    'switch.eco': {state: 'on'},
    'number.power': {state: '4'},
    'number.fan': {state: '1'},
    'sensor.rendered': {state: '1'},
    'sensor.chamber': {state: '1'},
    'sensor.inside': {state: '1'},
    'sensor.pellets': {state: '5'},
    'sensor.consumed': {state: '1'},
    'sensor.status': {state: 'off'},
    'sensor.fan': {state: '1'},
    'sensor.pressure': {state: '1'},
    'sensor.service': {state: '1'},
    'binary_sensor.door': {state: 'on'},
    'sensor.alert': {state: 'low_fuel'},
    'sensor.error': {state: 'ignition'},
  };
  const WEAR: Changes = {
    'sensor.heating_time': {state: '1'},
    'sensor.fuel_used': {state: '1'},
    'sensor.igniter_starts': {state: '1'},
    'sensor.misfires': {state: '1'},
    'sensor.overheatings': {state: '1'},
  };
  /** A `hass` where only `id` differs. */
  const only = (hass: Raw, id: string, changes: Changes): Raw => ({
    ...hass,
    states: {
      ...(hass.states as Raw),
      [id]: (home(changes).states as Raw)[id],
    },
  });

  it.each(Object.keys(NEW))('when %s alone changes', async (id) => {
    const hass = home();
    const el = await open(FULL, hass);
    const before = drawn(el);
    await give(el, only(hass, id, NEW));
    expect(drawn(el)).not.toBe(before);
  });

  it.each(Object.keys(WEAR))(
    'when %s alone changes, its counters open',
    async (id) => {
      const hass = home();
      const el = await open(FULL, hass);
      all(el, '.wear-toggle')[0]!.click();
      await now();
      const before = drawn(el);
      await give(el, only(hass, id, WEAR));
      expect(drawn(el)).not.toBe(before);
    }
  );

  it('when a sensor named with spaces around changes', async () => {
    const hass = home();
    const sensors = {sensor_door: ' binary_sensor.door '};
    const el = await open({sensors}, hass);
    await give(el, only(hass, 'binary_sensor.door', NEW));
    expect(lines(el, '.diagnostic')).toEqual([
      'diagnostic door | mdi:door-open | Door open',
    ]);
  });

  it('but not when only something else changes', async () => {
    const hass = home();
    const el = await open(FULL, hass);
    const before = drawn(el);
    await give(el, {
      ...hass,
      config: {unit_system: {temperature: 'K', pressure: 'bar'}},
      states: {...(hass.states as Raw), 'light.other': {state: 'on'}},
    });
    expect(drawn(el)).toBe(before);
  });
});

describe('the status of the stove', () => {
  it.each([
    ['off', 'off | sci:stove-off | Status: off'],
    ['pre_heating', 'amber | sci:stove-heat | Status: pre-heating'],
    ['ignition', 'amber | sci:stove-heat | Status: ignition'],
    ['pre_combustion', 'red | sci:stove-heat | Status: pre-combustion'],
    ['combustion', 'red | sci:stove-heat | Status: combustion'],
    ['eco', 'green | sci:stove-eco | Status: eco'],
    ['cooling', 'blue | sci:stove-cool | Status: cooling'],
    ['cold_start', 'amber | sci:stove-heat | Status: cold start'],
    ['cold_start_off', 'off | sci:stove-off | Status: cold start off'],
    ['hybrid_init', 'amber | sci:stove-heat | Status: hybrid init'],
    ['hybrid_start', 'red | sci:stove-heat | Status: hybrid start'],
    ['wood_start', 'amber | sci:stove-heat | Status: wood start'],
    ['wood_combustion', 'red | sci:stove-heat | Status: wood combustion'],
    ['wood_burning_off', 'blue | sci:stove-cool | Status: wood burning off'],
    ['unknown', 'off | sci:stove-unknow | Status: unknown'],
    ['a_new_phase', 'off | sci:stove-unknow | Status: a new phase'],
    [null, 'off | sci:stove-unknow | Status: N/A'],
  ])('reads %s', async (state, row) => {
    const el = await open(
      FULL,
      home({'sensor.status': state === null ? null : {state}})
    );
    expect(lines(el, '.status')).toEqual([`status ${row}`]);
    expect(all(el, '.stove-status').map(text)).toEqual([
      row.split('Status: ')[1],
    ]);
  });
});

describe('the measures of the stove', () => {
  it('come in one order, the diagnostics after the status', async () => {
    const el = await open(FULL, home({'binary_sensor.door': {state: 'on'}}));
    expect(lines(el, MEASURES)).toEqual([
      'temperature | mdi:timeline-clock-outline | Time to Service: 900hours',
      'status red | sci:stove-heat | Status: combustion',
      'diagnostics | mdi:door-open | Door open',
      'temperature medium | mdi:thermometer | External: 20.5°F',
      'temperature high | mdi:thermometer-high | Internal: 380°F',
      'temperature | mdi:gauge | Pressure: 37hPa',
    ]);
  });

  it.each([
    ['0', 'high', '0'],
    ['240', 'high', '240'],
    ['240.9', 'high', '240'],
    ['241', 'medium', '241'],
    ['480', 'medium', '480'],
    ['481', '', '481'],
  ])('count the hours before the service: %s', async (state, level, hours) => {
    const [row] = await measure('sensor.service', {state, attributes: {}});
    expect(row).toBe(
      `${`temperature ${level}`.trim()} | mdi:timeline-clock-outline | Time to Service: ${hours}h`
    );
  });

  it.each([{state: 'unknown'}, {state: ''}, null])(
    'hide the service when it reads nothing: %j',
    async (state) => {
      const [row] = await measure('sensor.service', state);
      expect(row).toContain('Status:');
    }
  );

  it.each([
    ['-3', 'low | mdi:thermometer-low', '-3°F'],
    ['0', 'low | mdi:thermometer-low', '0°F'],
    ['15.9', 'low | mdi:thermometer-low', '15.9°F'],
    ['16', 'medium | mdi:thermometer', '16°F'],
    ['24.9', 'medium | mdi:thermometer', '24.9°F'],
    ['25.0', 'high | mdi:thermometer-high', '25°F'],
  ])('colour the temperature %s', async (state, look, shown) => {
    const inside = await measure('sensor.inside', {state});
    expect(inside[2]).toBe(`temperature ${look} | External: ${shown}`);
    const chamber = await measure('sensor.chamber', {state});
    expect(chamber[3]).toBe(`temperature ${look} | Internal: ${shown}`);
  });

  it.each([{state: 'unavailable'}, {state: ' '}, null])(
    'say when a temperature reads nothing: %j',
    async (state) => {
      expect((await measure('sensor.inside', state))[2]).toBe(
        `${N_A} External: N/A`
      );
      expect((await measure('sensor.chamber', state))[3]).toBe(
        `${N_A} Internal: N/A`
      );
    }
  );

  it.each([
    ['0', 'temperature off', '0hPa'],
    ['0.0', 'temperature', '0.0hPa'],
    ['-12.50', 'temperature', '-12.50hPa'],
  ])('give the pressure as it is read: %s', async (state, look, shown) => {
    expect((await measure('sensor.pressure', {state}))[4]).toBe(
      `${look} | mdi:gauge | Pressure: ${shown}`
    );
  });

  it.each([{state: 'unknown'}, null])(
    'hide a pressure that reads nothing: %j',
    async (state) => {
      expect(await measure('sensor.pressure', state)).toHaveLength(4);
    }
  );

  it.each([{config: undefined}, {config: {}}, {config: {unit_system: {}}}])(
    'fall back to °C and Pa: %j',
    async (parts) => {
      const el = await open(FULL, home({}, {parts}));
      const rows = lines(el, MEASURES);
      expect(rows[2]).toContain('20.5°C');
      expect(rows[4]).toContain('37Pa');
      const {items} = all(el, 'sf-wheel')[0] as unknown as {items: Raw[]};
      expect(items[0]!.text).toBe('18°C');
    }
  );

  it('are the status and two unknown temperatures without sensors', async () => {
    expect(lines(await open({}), MEASURES)).toEqual([
      'status off | sci:stove-unknow | Status: N/A',
      `${N_A} External: N/A`,
      `${N_A} Internal: N/A`,
    ]);
  });
});

describe('the diagnostics of the stove', () => {
  const told = async (
    door: string,
    alert: string,
    error: Raw = {state: 'none'},
    parts: Raw = {}
  ): Promise<string[]> => {
    const changes = {
      'binary_sensor.door': {state: door},
      'sensor.alert': {state: alert},
      'sensor.error': error,
    };
    const el = await open(FULL, home(changes, {parts}));
    return all(el, '.diagnostic').map(
      (row) =>
        `${row.className} ${row.querySelector('sf-icon')!.getAttribute('icon')} ${text(row)} (${row.querySelector('.diagnostic-text')!.getAttribute('title')})`
    );
  };
  const DOOR = 'diagnostic door mdi:door-open Door open (Door open)';

  it('are absent when all is well', async () => {
    const el = await open();
    expect(all(el, '.diagnostics')).toEqual([]);
  });

  it('come as the door, the alert, the error', async () => {
    const error = {state: 'ignition_failure', attributes: {code: 'E101'}};
    expect(await told('on', 'low_fuel', error)).toEqual([
      DOOR,
      'diagnostic alert mdi:alert low fuel (low fuel)',
      'diagnostic error mdi:alert-octagon ignition failure (E101) (ignition failure (E101))',
    ]);
  });

  it('say the door once when the alert says it too', async () => {
    const alert = 'diagnostic alert mdi:alert door open (door open)';
    expect(await told('on', 'door_open')).toEqual([alert]);
    expect(await told('on', ' DOOR_OPEN ')).toEqual([
      'diagnostic alert mdi:alert DOOR OPEN (DOOR OPEN)',
    ]);
    expect(await told('off', 'door_open')).toEqual([alert]);
    expect(await told('on', 'none')).toEqual([DOOR]);
  });

  it('take the words of Home Assistant', async () => {
    const formatEntityState = ({state}: {state: string}) => `<${state}>`;
    expect(
      await told(
        'off',
        'low_fuel',
        {state: 'fault', attributes: {}},
        {formatEntityState}
      )
    ).toEqual([
      'diagnostic alert mdi:alert <low_fuel> (<low_fuel>)',
      'diagnostic error mdi:alert-octagon <fault> (<fault>)',
    ]);
  });

  it('cut a long title, never the text nor the code', async () => {
    const long = 'x'.repeat(250);
    expect(
      await told('off', long, {state: long, attributes: {code: 'E1'}})
    ).toEqual([
      `diagnostic alert mdi:alert ${long} (${'x'.repeat(199)}…)`,
      `diagnostic error mdi:alert-octagon ${long} (E1) (${'x'.repeat(194)}… (E1))`,
    ]);
  });

  it('come from a binary sensor for the door, from sensors for the rest', async () => {
    const sensors = {
      sensor_door: 'sensor.alert',
      sensor_alert: 'binary_sensor.door',
      sensor_error: 'binary_sensor.door',
    };
    const states = {
      'sensor.alert': {state: 'on'},
      'binary_sensor.door': {state: 'fault'},
    };
    expect(lines(await open({sensors}, home(states)), '.diagnostic')).toEqual(
      []
    );
  });

  it('are read aloud as they come', async () => {
    const el = await open(FULL, home({'binary_sensor.door': {state: 'on'}}));
    const [zone] = all(el, '.diagnostics');
    expect(zone!.getAttribute('role')).toBe('status');
    expect(zone!.getAttribute('aria-live')).toBe('polite');
  });
});

describe('the fuel of the stove', () => {
  const quantity = async (state: Raw | null, more: Raw = {}) =>
    gauge(
      await open({...FULL, ...more}, home({'sensor.pellets': state})),
      'sf-circle-progress-bar'
    );
  const stock = async (state: Raw | null, more: Raw = {}) =>
    gauge(
      await open({...FULL, ...more}, home({'counter.bags': state})),
      'sf-stack-bar'
    );
  const cost = async (state: Raw | null, parts?: Raw) =>
    lines(
      await open(FULL, home({'input_number.cost': state}, {parts})),
      '.pellet-cost'
    );

  it.each([
    ['65', 65],
    ['0', 0],
    ['0.5', 50],
    ['42.7 %', 43],
  ])('fills the gauge: %s', async (state, val) => {
    const [bar] = await quantity({state});
    expect(bar).toEqual({
      label: 'Fuel quantity',
      val: expect.closeTo(val, 0),
      threshold: 0.1,
    });
  });

  it('takes the thresholds of the configuration, zero included', async () => {
    const [bar] = await quantity(
      {state: '5'},
      {pellet_quantity_threshold: 0.4}
    );
    expect(bar!.threshold).toBe(0.4);
    const [none] = await quantity({state: '5'}, {pellet_quantity_threshold: 0});
    expect(none!.threshold).toBe(0);
    const [bags] = await stock({state: '5'}, {storage_counter_threshold: 0.6});
    expect(bags!.threshold).toBe(0.6);
    const [zero] = await stock({state: '5'}, {storage_counter_threshold: 0});
    expect(zero!.threshold).toBe(0);
  });

  it.each([{state: 'unknown'}, {state: ''}, null])(
    'hides what reads nothing: %j',
    async (state) => {
      expect(await quantity(state)).toEqual([]);
      expect(await stock(state)).toEqual([]);
      expect(await cost(state)).toEqual([]);
    }
  );

  it.each([
    [{state: '12', attributes: {maximum: 20}}, 12, 20],
    [{state: '3.9', attributes: {}}, 3, 100],
    [{state: '0', attributes: {maximum: 0}}, 0, 0],
  ])('counts the bags: %j', async (state, val, max) => {
    expect(await stock(state)).toEqual([
      {label: 'Stock', val, max, threshold: 0.1},
    ]);
  });

  it.each([
    [{state: '126.5'}, '126.50 €'],
    [{state: ' 0 '}, '0.00 €'],
    [{state: '-3'}, '-3.00 €'],
    [{state: '999999999'}, '999,999,999.00 €'],
    [{state: '-999999999'}, '-999,999,999.00 €'],
    [{state: '7', attributes: {}}, '7.00'],
  ])('gives the cost: %j', async (state, amount) => {
    expect(await cost(state)).toEqual([
      `pellet-cost | mdi:cash | Cost${amount}`,
    ]);
  });

  it.each(['1000000000', '-1000000000', '  ', '12 €', 'Infinity', 12])(
    'hides a cost it cannot read: %s',
    async (state) => {
      expect(await cost({state})).toEqual([]);
    }
  );

  it.each([
    [{locale: {language: 'de'}, language: 'en'}, '1.234,50 €'],
    [{locale: undefined, language: 'de'}, '1.234,50 €'],
    [{locale: undefined, language: undefined}, '1,234.50 €'],
  ])(
    'writes the cost in the language of the person: %j',
    async (parts, amount) => {
      const [row] = await cost({state: '1234.5'}, parts);
      expect(row!.replace(/\u00a0/g, ' ')).toContain(amount);
    }
  );
});

describe('the powers of the stove', () => {
  const powers = async (state: Raw | null): Promise<string[]> => {
    const ids = ['sensor.rendered', 'sensor.consumed', 'sensor.fan'];
    const changes = Object.fromEntries(ids.map((id) => [id, state]));
    return lines(await open(FULL, home(changes)), '.powers > *');
  };

  it('are what it renders, what it consumes and its fan', async () => {
    expect(lines(await open(), '.powers > *')).toEqual([
      'power | mdi:lightning-bolt | Render 8.5 kW',
      'power | mdi:lightning-bolt | Consume 120 W',
      'power | mdi:speedometer | Fan speed 4 rpm',
    ]);
  });

  it('do without a unit, and keep a zero', async () => {
    expect(await powers({state: '0', attributes: {}})).toEqual([
      'power | mdi:lightning-bolt | Render 0',
      'power | mdi:lightning-bolt | Consume 0',
      'power | mdi:speedometer | Fan speed 0',
    ]);
  });

  it.each([
    {state: 'unavailable', attributes: {unit_of_measurement: 'W'}},
    null,
  ])(
    'are not known, and the fan is hidden, when nothing is read: %j',
    async (state) => {
      expect(await powers(state)).toEqual([
        'power | mdi:lightning-bolt | Render N/A',
        'power | mdi:lightning-bolt | Consume N/A',
      ]);
    }
  );

  it('are dimmed when they are not known', async () => {
    const el = await open(FULL, home({'sensor.rendered': null}));
    expect(
      all(el, '.powers .power > div:last-child').map((value) => value.className)
    ).toEqual(['nothing', '', '']);
  });
});

describe('the wear counters of the stove', () => {
  const toggle = async (el: Card): Promise<void> => {
    all(el, '.wear-toggle')[0]!.click();
    await now();
  };
  const isOpen = (el: Card): boolean => all(el, '.wear-view').length === 1;
  const without = {...FULL, sensors: {sensor_status: SENSORS.sensor_status}};

  it('take the place of the card, then give it back', async () => {
    const el = await open();
    const before = drawn(el);
    await toggle(el);
    expect(drawn(el)).toMatchSnapshot();
    expect(all(el, '.content, .bottom')).toEqual([]);
    await toggle(el);
    expect(drawn(el)).toBe(before);
  });

  it('have no button without a counter', async () => {
    expect(all(await open(without), '.wear-toggle')).toEqual([]);
    expect(all(await open({}), '.wear-toggle')).toEqual([]);
  });

  it('stay open for a configuration that keeps one', async () => {
    const el = await open();
    await toggle(el);
    configure(el, {sensors: {sensor_misfires: 'sensor.misfires'}});
    await now();
    expect(isOpen(el)).toBe(true);
    expect(lines(el, '.wear-counter')).toHaveLength(1);
  });

  it('close for a configuration that has none, and start closed when they return', async () => {
    const el = await open();
    await toggle(el);
    configure(el, without);
    await now();
    expect(isOpen(el)).toBe(false);
    expect(all(el, '.content')).toHaveLength(1);
    configure(el, FULL);
    await now();
    expect(isOpen(el)).toBe(false);
    await toggle(el);
    configure(el, {});
    configure(el, FULL);
    await now();
    expect(isOpen(el)).toBe(false);
  });
});

describe('the stove card in a dashboard', () => {
  const make = (): Card => document.createElement('sci-fi-stove') as Card;

  it.each([{}, {entity: ''}, {entity: 4}, {entity: null}])(
    'refuses a configuration without a stove: %j',
    (config) => {
      expect(() =>
        make().setConfig({type: 'custom:sci-fi-stove', ...config})
      ).toThrow('You need to define an entity');
    }
  );

  it('refuses a configuration without a type', () => {
    expect(() => make().setConfig({entity: STOVE})).toThrow(
      "Config must include a valid 'type' string"
    );
  });

  it('is tall once it is configured', () => {
    const el = make() as Card & {getCardSize(): number};
    expect(el.getCardSize()).toBe(3);
    configure(el, {});
    expect(el.getCardSize()).toBe(15);
  });

  it('offers its editor and a first configuration', () => {
    const card = customElements.get('sci-fi-stove') as unknown as {
      getConfigElement(): HTMLElement;
      getStubConfig(): unknown;
    };
    expect(card.getConfigElement().localName).toBe('sci-fi-stove-editor');
    expect(card.getStubConfig()).toEqual({
      type: 'custom:sci-fi-stove',
      entity: 'climate.poele',
    });
  });
});
