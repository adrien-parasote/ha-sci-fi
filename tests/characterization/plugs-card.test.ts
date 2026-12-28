// @vitest-environment happy-dom
/** What the plugs card shows of a plug: its header, its image, its sensors, and the plugs to choose from. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Changes,
  FAN,
  LAMP,
  type Raw,
  TV,
  choose,
  give,
  home,
  now,
  one,
  open,
  reconfigure,
  setUpCanvas,
  shown,
} from './plugs-page.js';
import {type Card, all, setUpPage, text} from './workbench-page.js';

vi.mock('chart.js/auto', async () => ({
  default: (await import('./plugs-page.js')).DrawnChart,
}));

const without = (...ids: string[]): Changes =>
  Object.fromEntries(ids.map((id) => [id, null]));
const classes = (el: Card, selector: string): string[] =>
  all(el, selector).map(({className}) => className.trim());
const icon = (el: Card, zone: string): string | null =>
  one(el, `${zone} > sf-icon`).getAttribute('icon');
const sensors = (el: Card): string[] =>
  all(el, '.sensors .sensor').map((sensor) => {
    const [first] = sensor.children;
    return `${first!.localName} ${first!.getAttribute('icon')} | ${first!.getAttribute('label') ?? text(sensor.querySelector('.name'))}`;
  });
const plug = (sensorEntries: Raw): Raw => ({...FAN, sensors: sensorEntries});

beforeEach(async () => {
  await setUpPage();
  setUpCanvas();
});
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the plugs card', () => {
  it.each([
    ['on', {}],
    ['off', {'switch.tv': {state: 'off'}, 'switch.tv_lock': {state: 'off'}}],
    ['unavailable', {'switch.tv': {state: 'unavailable'}}],
    ['unknown', {'switch.tv': {state: 'unknown'}}],
    ['lost', without('switch.tv')],
  ])('shows a plug that is %s', async (_state, changes: Changes) => {
    const el = await open([TV, LAMP], home(changes));
    expect(shown(el, 'ha-card')).toMatchSnapshot();
  });

  it('speaks French to a person who reads French', async () => {
    await setLocale('fr');
    const el = await open(
      [TV],
      home({'switch.tv': {state: 'unavailable'}}, {language: 'fr'})
    );
    expect(shown(el, '.offline-tag, .value, .footer')).toMatchSnapshot();
    await give(el, home({}, {language: 'fr'}));
    expect(shown(el, '.sub-title, .value')).toMatchSnapshot();
  });

  it('is empty without a plug', async () => {
    const el = await open([]);
    expect(shown(el, 'ha-card')).toEqual(['ha-card']);
    el.setConfig({type: 'custom:sci-fi-plugs'});
    await now();
    expect(shown(el, 'ha-card')).toEqual(['ha-card']);
  });

  it('names what is configured when Home Assistant knows none of it', async () => {
    const el = await open(
      [LAMP],
      home(without('switch.lamp', 'sensor.lamp_power'))
    );
    expect(text(one(el, '.sf-error-message'))).toBe(
      'Entity not found: switch.lamp, sensor.lamp_power'
    );
  });

  it('is redrawn when a state it shows changes, a sensor included', async () => {
    const el = await open();
    await give(el, home({'sensor.tv_energy': {state: '9.9'}}));
    expect(classes(el, '.header .title')).toEqual(['title on']);
    expect(text(all(el, '.value')[0])).toBe('9.9 kWh');
    await give(el, home({'switch.tv': {state: 'off'}}));
    expect(classes(el, '.header .title')).toEqual(['title']);
  });

  it('is as tall as 13 rows, as 3 before it is configured', async () => {
    const size = (el: Card) =>
      (el as unknown as {getCardSize(): number}).getCardSize();
    expect(size(document.createElement('sci-fi-plugs') as Card)).toBe(3);
    expect(size(await open())).toBe(13);
  });

  it('gives its editor and an empty configuration to start from', () => {
    const card = customElements.get('sci-fi-plugs') as unknown as {
      getConfigElement(): HTMLElement;
      getStubConfig(): unknown;
    };
    expect(card.getConfigElement().localName).toBe('sci-fi-plugs-editor');
    expect(card.getStubConfig()).toEqual({
      type: 'custom:sci-fi-plugs',
      devices: [],
    });
  });
});

describe('the header of the plugs card', () => {
  it.each([
    ['its configured name', TV, {}, 'Television'],
    ['its name in Home Assistant', {...TV, name: ''}, {}, 'TV plug'],
    ['its id', FAN, {}, 'switch.fan'],
    [
      'its id once lost',
      {...TV, name: undefined},
      without('switch.tv'),
      'switch.tv',
    ],
  ])('names a plug by %s', async (_by, device: Raw, changes: Changes, name) => {
    const el = await open([device], home(changes));
    expect(text(one(el, '.header .title'))).toBe(name);
    expect(one(el, '.footer .number sf-button').getAttribute('label')).toBe(
      name
    );
  });

  it.each([
    [{model: 'SP 120', manufacturer: 'Innr'}, ['SP 120 by Innr']],
    [{model: 'SP 120', manufacturer: null}, ['SP 120']],
    [{model: null, manufacturer: 'Innr'}, ['Innr']],
    [{model: null, manufacturer: null}, []],
    [undefined, []],
  ])('says what the device is: %j', async (tv, said) => {
    const el = await open([TV], home({}, {parts: {devices: {tv}}}));
    expect(all(el, '.sub-title').map(text)).toEqual(said);
    expect(all(el, '.offline-tag')).toEqual([]);
  });

  it.each([
    ['salon', 'mdi:sofa'],
    ['attic', 'mdi:power-socket-fr'],
    ['nowhere', 'mdi:power-socket-fr'],
    [null, 'mdi:power-socket-fr'],
  ])('carries the icon of the area %s', async (area_id, shownIcon) => {
    const el = await open([TV], home({}, {parts: {devices: {tv: {area_id}}}}));
    expect(icon(el, '.header')).toBe(shownIcon);
  });

  it('does without the registries', async () => {
    const parts = {devices: undefined, areas: undefined};
    const el = await open([TV], home({}, {parts}));
    expect(icon(el, '.header')).toBe('mdi:power-socket-fr');
    const area = home({}, {parts: {areas: undefined}});
    expect(icon(await open([TV], area), '.header')).toBe('mdi:power-socket-fr');
  });

  it('follows a device that is given another model', async () => {
    const hass = home();
    const el = await open([TV], hass);
    await give(el, {...hass, devices: {tv: {model: 'SP 240'}}});
    expect(text(one(el, '.sub-title'))).toBe('SP 240');
  });
});

describe('the image of a plug', () => {
  it.each([
    ['on', {}, 'mdi:power-socket-fr'],
    ['off', {}, 'sci:power-socket-fr-off'],
    ['on', {active_icon: 'mdi:fan'}, 'mdi:fan'],
    ['off', {active_icon: 'mdi:fan'}, 'sci:power-socket-fr-off'],
    ['off', {inactive_icon: 'mdi:fan-off'}, 'mdi:fan-off'],
    ['on', {inactive_icon: 'mdi:fan-off'}, 'mdi:power-socket-fr'],
  ])('%s, with %j', async (state, icons, expected) => {
    const el = await open([{...FAN, ...icons}], home({'switch.fan': {state}}));
    expect(icon(el, '.icon-container')).toBe(expected);
    expect(one(el, '.footer .number sf-button').getAttribute('icon')).toBe(
      expected
    );
  });
});

describe('the sensors of a plug', () => {
  it('are in the order of their ids, without the power nor the hidden ones', async () => {
    expect(sensors(await open())).toEqual([
      'sf-button-card-select mdi:restart | After a cut',
      'sf-icon mdi:flash | Energy',
      'sf-icon mdi:lock | Child lock',
    ]);
  });

  it('have a name and an icon when none is configured', async () => {
    const entries = {
      'sensor.tv_energy': {},
      'select.tv_boot': {},
      'switch.tv_lock': {},
    };
    expect(sensors(await open([plug(entries)]))).toEqual([
      'sf-button-card-select mdi:format-list-bulleted | select.tv_boot',
      'sf-icon mdi:information-outline | sensor.tv_energy',
      'sf-icon mdi:lock-outline | switch.tv_lock',
    ]);
    const named = home(
      Object.fromEntries(
        Object.keys(entries).map((id) => [
          id,
          {attributes: {friendly_name: `Named ${id}`}},
        ])
      )
    );
    expect(sensors(await open([plug(entries)], named))).toEqual([
      'sf-button-card-select mdi:format-list-bulleted | Named select.tv_boot',
      'sf-icon mdi:information-outline | Named sensor.tv_energy',
      'sf-icon mdi:lock-outline | Named switch.tv_lock',
    ]);
  });

  it('are left out one by one when Home Assistant lost them', async () => {
    const el = await open([TV], home(without('sensor.tv_energy')));
    expect(sensors(el)).toEqual([
      'sf-button-card-select mdi:restart | After a cut',
      'sf-icon mdi:lock | Child lock',
    ]);
  });

  it.each([
    ['none', undefined],
    ['its power alone', LAMP.sensors],
    ['a power said otherwise than by true', {'sensor.tv_energy': {power: 1}}],
    ['a hidden one', {'sensor.tv_energy': {show: false}}],
  ])('have no zone when the plug has %s', async (_what, entries) => {
    const el = await open([{...FAN, sensors: entries}]);
    expect(all(el, '.sensors')).toEqual([]);
  });

  it('say a value without a unit as it is', async () => {
    const el = await open([plug({'sensor.lamp_power': {}})]);
    expect(text(one(el, '.value'))).toBe('0');
  });

  it('offer the choices of a list, none when Home Assistant gives none', async () => {
    const offered = (el: Card) =>
      (one(el, 'sf-button-card-select') as unknown as {items: unknown}).items;
    const choice = (id: string) => ({id, text: id, icon: 'mdi:circle-medium'});
    expect(offered(await open())).toEqual(
      ['on', 'off', 'previous'].map(choice)
    );
    const bare = home({'select.tv_boot': {attributes: {}}});
    expect(offered(await open([TV], bare))).toEqual([]);
    const offline = home({'switch.tv': {state: 'unavailable'}});
    expect(offered(await open([TV], offline))).toEqual([]);
  });
});

describe('the foot of the plugs card', () => {
  const active = (el: Card) =>
    all(el, '.footer .number sf-button').map((button) =>
      [button.className, button.hasAttribute('current')].join(' ').trim()
    );
  const title = (el: Card) => text(one(el, '.header .title'));

  it('hides its arrows for a single plug', async () => {
    expect(classes(await open(), '.footer > div')).toEqual([
      'hide',
      'number',
      'hide',
    ]);
    expect(classes(await open([TV, FAN]), '.footer > div')).toEqual([
      '',
      'number',
      '',
    ]);
  });

  it('shows the plug that is chosen', async () => {
    const el = await open([TV, LAMP, FAN]);
    expect(active(el)).toEqual(['active true', 'false', 'false']);
    await choose(el, 1);
    expect(title(el)).toBe('Lamp plug');
    expect(active(el)).toEqual(['false', 'active true', 'false']);
  });

  it('goes round the plugs, both ways', async () => {
    const el = await open([TV, LAMP, FAN]);
    const go = async (side: number) => {
      const arrow = all(el, '.footer > div:not(.number) sf-button')[side]!;
      one(arrow, '.btn').click();
      await now();
      return title(el);
    };
    expect([await go(1), await go(1), await go(1)]).toEqual([
      'Lamp plug',
      'switch.fan',
      'Television',
    ]);
    expect([await go(0), await go(0), await go(0)]).toEqual([
      'switch.fan',
      'Lamp plug',
      'Television',
    ]);
  });

  it('keeps the plug shown when the configuration changes, unless it is gone', async () => {
    const el = await open([TV, LAMP, FAN]);
    await choose(el, 1);
    await reconfigure(el, TV, LAMP);
    expect(title(el)).toBe('Lamp plug');
    await reconfigure(el, TV);
    expect(title(el)).toBe('Television');
    await reconfigure(el, TV, LAMP);
    expect(title(el)).toBe('Television');
  });
});
