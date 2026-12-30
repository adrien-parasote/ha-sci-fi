// @vitest-environment happy-dom
/** The bar at the foot of the stove card: what it offers, what a gesture asks of Home Assistant, what the card says of it. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Changes,
  FULL,
  type Raw,
  STOVE,
  home,
  now,
  open,
  stoveWith,
  toasts,
} from './stove-page.js';
import {type Card, all, setUpPage} from './workbench-page.js';

type Service = (domain: string, name: string, data: Raw) => Promise<unknown>;
let service: ReturnType<typeof vi.fn<Service>>;

const bar = (config: Raw = {}, changes: Changes = {}, language = 'en') =>
  open(config, home(changes, {service, language}));

/** The controls of the bar, in order: what each is, says and offers. */
const controls = (el: Card): unknown[] =>
  [...el.shadowRoot!.querySelector('.bottom')!.children].map((control) => {
    const {title, text, icon, items, selectedId} = control as unknown as Raw;
    const offered = (items as Raw[] | undefined)?.map((item) =>
      [item.id, item.text, item.icon].filter((part) => part).join(' ')
    );
    return [
      control.localName,
      [title, text, icon, selectedId].filter((part) => part).join(' | '),
      ...(offered ? [offered] : []),
    ];
  });

const act = async (
  el: Card,
  selector: string,
  event: string,
  detail: unknown,
  rank = 0
): Promise<void> => {
  all(el, selector)[rank]!.dispatchEvent(
    new CustomEvent(event, {bubbles: true, composed: true, detail})
  );
  await now();
};
const mode = (el: Card, id: string) =>
  act(el, 'sf-button-card-select', 'button-select', {id});
const preset = (el: Card, id: string) =>
  act(el, 'sf-button-card-select', 'button-select', {id}, 1);
const temperature = (el: Card, id: unknown) =>
  act(el, 'sf-wheel', 'wheel-change', {id});

beforeEach(async () => {
  await setUpPage();
  service = vi.fn<Service>(() => Promise.resolve({}));
});
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the bar of the stove card', () => {
  it('offers the modes, the temperatures and the presets of the stove', async () => {
    expect(controls(await bar())).toEqual([
      [
        'sf-button-card-select',
        'Mode | Heat | mdi:fire',
        [
          'off off mdi:power',
          'heat heat mdi:fire',
          'cool cool mdi:snowflake',
          'auto auto mdi:information-off-outline',
        ],
      ],
      [
        'sf-wheel',
        'Temperature | 21',
        ['18 18°F', '19 19°F', '20 20°F', '21 21°F', '22 22°F', '23 23°F'],
      ],
      [
        'sf-button-card-select',
        'Preset | None | mdi:circle-medium',
        [
          'none none mdi:circle-medium',
          'eco eco mdi:leaf',
          'turbo turbo mdi:circle-medium',
        ],
      ],
    ]);
  });

  it('opens its lists above', async () => {
    const lists = all(await bar(), 'sf-button-card-select');
    expect(lists.map((list) => list.getAttribute('position'))).toEqual([
      'above',
      'above',
    ]);
  });

  it('offers little for a stove that says nothing', async () => {
    const temperatures = Array.from(
      {length: 16},
      (_, i) => `${15 + i} ${15 + i}°F`
    );
    expect(controls(await bar({}, {[STOVE]: {attributes: {}}}))).toEqual([
      ['sf-button-card-select', 'Mode | Heat | mdi:fire', []],
      ['sf-wheel', 'Temperature | 20', temperatures],
    ]);
  });

  it.each([
    ['off', 'Off | mdi:power'],
    ['heat', 'Heat | mdi:fire'],
    ['cool', 'Cool | mdi:snowflake'],
    ['auto', 'Auto | mdi:information-off-outline'],
    ['dry', 'dry | mdi:information-off-outline'],
  ])('names the mode %s', async (state, shown) => {
    const el = await bar({}, stoveWith({}, state));
    expect(controls(el)[0]).toContain(`Mode | ${shown}`);
  });

  it.each([
    ['none', 'None | mdi:circle-medium'],
    ['eco', 'Eco | mdi:leaf'],
    ['turbo', 'turbo | mdi:circle-medium'],
    [undefined, 'None | mdi:circle-medium'],
  ])('names the preset %s', async (preset_mode, shown) => {
    const el = await bar({}, stoveWith({preset_mode}));
    expect(controls(el)[2]).toContain(`Preset | ${shown}`);
  });

  it.each([
    [{temperature: 20.5}, '21'],
    [{temperature: 20.4}, '20'],
    [{temperature: 0}, '18'],
    [{temperature: null}, '19'],
    [{temperature: undefined, current_temperature: null}, '20'],
  ])('stops the wheel on the asked temperature: %j', async (attributes, id) => {
    const el = await bar({}, stoveWith(attributes));
    expect(controls(el)[1]).toContain(`Temperature | ${id}`);
  });
});

describe('a gesture on the bar of the stove card', () => {
  it.each([
    [undefined, STOVE],
    ['climate.other', 'climate.other'],
  ])('asks the stove, whose entity_id is %s', async (entity_id, asked) => {
    const el = await bar({}, stoveWith({entity_id}));
    await mode(el, 'off');
    await temperature(el, '22');
    await preset(el, 'eco');
    expect(service.mock.calls).toEqual([
      ['climate', 'set_hvac_mode', {entity_id: asked, hvac_mode: 'off'}],
      ['climate', 'set_temperature', {entity_id: asked, temperature: 22}],
      ['climate', 'set_preset_mode', {entity_id: asked, preset_mode: 'eco'}],
    ]);
    expect(toasts(el)).toEqual([
      'success HVAC mode changed',
      'success Temperature changed',
      'success Preset changed',
    ]);
  });

  it('is a press of the person', async () => {
    const el = await bar();
    const pressed = (root: Element, selector: string): void =>
      all(root, selector)[0]!.click();
    pressed(all(el, 'sf-button-card-select')[0]!, '.item');
    pressed(
      all(all(el, 'sf-wheel')[0]!, 'sf-button.up')[0]!,
      'button, .btn, [role="button"]'
    );
    await now();
    expect(service.mock.calls.map(([, name]) => name)).toEqual([
      'set_hvac_mode',
      'set_temperature',
    ]);
  });

  it.each([
    ['two hundred temperatures', {min_temp: 1, max_temp: 200}, 1, 200],
    ['the usual ones past two hundred', {min_temp: 1, max_temp: 201}, 15, 30],
    ['the usual ones on a huge maximum', {min_temp: 5, max_temp: 1e10}, 15, 30],
    ['the usual ones on inverted bounds', {min_temp: 30, max_temp: 5}, 15, 30],
  ])('O3: offers %s', async (_, attributes, first, last) => {
    const el = await bar({}, stoveWith(attributes));
    const {items} = all(el, 'sf-wheel')[0] as unknown as {items: Raw[]};
    expect(items).toEqual(
      Array.from({length: last - first + 1}, (_, i) => ({
        id: String(first + i),
        text: `${first + i}°F`,
      }))
    );
  });

  it('asks nothing for a temperature that is not a number', async () => {
    const el = await bar();
    await temperature(el, 'warm');
    await temperature(el, undefined);
    expect(service).not.toHaveBeenCalled();
    expect(toasts(el)).toEqual([]);
  });

  it('reads the number a temperature starts with', async () => {
    const el = await bar();
    await temperature(el, '20.5°C');
    expect(service.mock.calls[0]![2]).toEqual({
      entity_id: STOVE,
      temperature: 20.5,
    });
  });

  it('says why Home Assistant refuses', async () => {
    service.mockRejectedValue(new Error('No answer'));
    const el = await bar(FULL);
    await mode(el, 'off');
    await temperature(el, '22');
    await act(el, 'sf-button-card', 'button-click', undefined);
    expect(toasts(el)).toEqual([
      'error No answer',
      'error No answer',
      'error No answer',
    ]);
  });

  it('is told in French to a person who reads French', async () => {
    await setLocale('fr');
    const el = await bar(FULL, {}, 'fr');
    await mode(el, 'off');
    await temperature(el, '22');
    await act(el, 'sf-button-card', 'button-click', undefined);
    const plain = await bar({}, {}, 'fr');
    await preset(plain, 'eco');
    expect([...toasts(el), ...toasts(plain)]).toMatchSnapshot();
  });
});

describe('the eco command of the stove card', () => {
  const eco = {switch_eco_mode: 'switch.eco'};

  it.each([
    ['on', 'Eco | On | mdi:leaf'],
    ['off', 'Eco | Off | mdi:circle-medium'],
    ['unavailable', 'Eco | Off | mdi:circle-medium'],
  ])('is a switch in place of the presets: %s', async (state, shown) => {
    const el = await bar(eco, {'switch.eco': {state}});
    expect(controls(el)).toHaveLength(3);
    expect(controls(el)[2]).toEqual(['sf-button-card', shown]);
  });

  it('turns the switch over', async () => {
    const el = await bar(eco);
    await act(el, 'sf-button-card', 'button-click', undefined);
    expect(service.mock.calls).toEqual([
      ['switch', 'toggle', {entity_id: 'switch.eco'}],
    ]);
    expect(toasts(el)).toEqual(['success Eco mode changed']);
  });

  it('is a preset again when the switch is lost', async () => {
    const el = await bar(eco, {'switch.eco': null});
    expect(all(el, 'sf-button-card')).toEqual([]);
    expect(controls(el)[2]).toContain('Preset | None | mdi:circle-medium');
  });

  it('is absent without a switch nor a preset', async () => {
    const el = await bar({}, stoveWith({preset_modes: []}));
    expect(controls(el)).toHaveLength(2);
  });
});
