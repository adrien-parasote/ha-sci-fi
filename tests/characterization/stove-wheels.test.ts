// @vitest-environment happy-dom
/** The power wheel and the fan wheel of the stove card: what they offer, and the one value sent once the person stops choosing. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  type Changes,
  FAN,
  POWER,
  type Raw,
  configure,
  give,
  home,
  now,
  open,
  stoveWith,
  toasts,
} from './stove-page.js';
import {type Card, all, setUpPage, text} from './workbench-page.js';

type Service = (domain: string, name: string, data: Raw) => Promise<unknown>;
let service: ReturnType<typeof vi.fn<Service>>;
type Wheel = HTMLElement & {
  items: {id: string; text: string}[];
  selectedId: string | null;
  disabled: boolean;
};

const BOTH = {number_power_level: POWER, number_fan_speed: FAN};
const OTHER = 'input_number.other';
const house = (changes: Changes = {}, language = 'en'): Raw =>
  home(changes, {service, language});
const stove = (changes: Changes = {}, config: Raw = BOTH): Promise<Card> =>
  open(config, house(changes));
const range = (min: unknown, max: unknown, step: unknown): Raw => ({
  min,
  max,
  step,
});

const wheel = (el: Card, name: string): Wheel =>
  all(el, `sf-wheel.${name}`)[0] as Wheel;
const offered = (el: Card, name = 'power-level'): string =>
  wheel(el, name)
    .items.map((item) => item.text)
    .join(' ');
const chosen = (el: Card, name = 'power-level'): string =>
  wheel(el, name).selectedId!;
/** The names of the wheels of the bar, without that of the temperature. */
const wheels = (el: Card): string[] =>
  all(el, '.bottom sf-wheel')
    .slice(1)
    .map((one) => one.className);

const choose = async (
  el: Card,
  id: unknown,
  name = 'power-level'
): Promise<void> => {
  wheel(el, name).dispatchEvent(
    new CustomEvent('wheel-change', {
      bubbles: true,
      composed: true,
      detail: {id},
    })
  );
  await now();
};
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const sent = (): string[] =>
  service.mock.calls.map(
    ([domain, name, data]) =>
      `${domain}.${name} ${data.entity_id as string} ${JSON.stringify(data.value)}`
  );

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

describe('the number wheels of the stove card', () => {
  it('stand between the temperature and the eco command, the power first', async () => {
    const el = await stove();
    expect(
      [...el.shadowRoot!.querySelector('.bottom')!.children].map((control) =>
        `${control.localName} ${control.className}`.trim()
      )
    ).toEqual([
      'sf-button-card-select',
      'sf-wheel',
      'sf-wheel power-level',
      'sf-wheel fan-speed',
      'sf-button-card-select',
    ]);
    expect(wheels(await stove({}, {number_fan_speed: FAN}))).toEqual([
      'fan-speed',
    ]);
    expect(wheels(await stove({}, {}))).toEqual([]);
  });

  it('offer the values of their entity by rank, and stop on its state', async () => {
    const el = await stove();
    expect(wheel(el, 'power-level').items.map((item) => item.id)).toEqual([
      '0',
      '1',
      '2',
      '3',
      '4',
    ]);
    expect([offered(el), chosen(el)]).toEqual(['1 2 3 4 5', '1']);
    expect([offered(el, 'fan-speed'), chosen(el, 'fan-speed')]).toEqual([
      '0 1 2 3 4 5',
      '3',
    ]);
  });

  it('are named for the eye and for a screen reader', async () => {
    const el = await stove();
    const names = ['power-level', 'fan-speed'].map((name) => {
      const one = wheel(el, name);
      return [
        text(all(one, '.text')[0]),
        one.getAttribute('aria-label'),
        one.hasAttribute('title'),
        one.disabled,
      ];
    });
    expect(names).toEqual([
      ['Power', 'Power', false, false],
      ['Fan', 'Fan', false, false],
    ]);
  });

  it.each([
    [range(0, 1, 0.25), '0.3', '0.00 0.25 0.50 0.75 1.00', '1'],
    [range(2, 8, 3), '4', '2 5 8', '1'],
    [range(1, 5, 1), '-7', '1 2 3 4 5', '0'],
    [range(1, 5, 1), '40', '1 2 3 4 5', '4'],
    [{}, '3', '1 2 3 4 5', '2'],
    [range(5, 1, 1), '3', '1 2 3 4 5', '2'],
    [range(1, 51, 1), '3', '1 2 3 4 5', '2'],
  ])('follow the range %j, at %s', async (attributes, state, values, id) => {
    const el = await stove({[POWER]: {state, attributes}});
    expect([offered(el), chosen(el)]).toEqual([values, id]);
  });

  it('fall back to a fan that can stop', async () => {
    const el = await stove({[FAN]: {state: '0', attributes: {}}});
    expect(offered(el, 'fan-speed')).toBe('0 1 2 3 4 5');
  });

  it.each(['unavailable', 'unknown', ''])(
    'are off while their entity reads nothing: %s',
    async (state) => {
      const el = await stove({[POWER]: {state}, [FAN]: {state}});
      const looks = ['power-level', 'fan-speed'].map((name) => {
        const {disabled, selectedId, title} = wheel(el, name);
        return [disabled, selectedId, title];
      });
      expect(looks).toEqual([
        [true, null, 'Power level unavailable'],
        [true, null, 'Fan speed unavailable'],
      ]);
      await choose(el, '1');
      await choose(el, '1', 'fan-speed');
      expect(chosen(el)).toBeNull();
      await wait(1000);
      expect(service).not.toHaveBeenCalled();
    }
  );

  it('are absent for an entity that is lost or that cannot be set', async () => {
    expect(wheels(await stove({[POWER]: null}))).toEqual(['fan-speed']);
    const config = {
      number_power_level: 'sensor.rendered',
      number_fan_speed: FAN,
    };
    expect(wheels(await stove({}, config))).toEqual(['fan-speed']);
  });

  it('are one for one entity', async () => {
    const config = {number_power_level: POWER, number_fan_speed: POWER};
    expect(wheels(await stove({}, config))).toEqual(['power-level']);
  });
});

describe('a choice on a number wheel of the stove card', () => {
  it('is sent 400 ms later, once', async () => {
    const el = await stove();
    await choose(el, '3');
    expect(chosen(el)).toBe('3');
    await wait(399);
    expect(service).not.toHaveBeenCalled();
    await wait(1);
    expect(sent()).toEqual(['number.set_value number.power 4']);
    await now();
    expect(toasts(el)).toEqual(['success Power level changed']);
    await wait(2000);
    expect(service).toHaveBeenCalledTimes(1);
  });

  it('is a press on an arrow', async () => {
    const el = await stove();
    all(
      all(wheel(el, 'power-level'), 'sf-button.up')[0]!,
      'button, .btn'
    )[0]!.click();
    await wait(400);
    expect(sent()).toEqual(['number.set_value number.power 3']);
  });

  it('gives way to the next one, which waits its own time', async () => {
    const el = await stove();
    await choose(el, '2');
    await wait(300);
    await choose(el, '3');
    await wait(300);
    await choose(el, '4');
    await wait(399);
    expect(service).not.toHaveBeenCalled();
    await wait(1);
    expect(sent()).toEqual(['number.set_value number.power 5']);
  });

  it('leaves the other wheel to its own time', async () => {
    const el = await stove();
    await choose(el, '4');
    await wait(200);
    await choose(el, '1', 'fan-speed');
    expect([chosen(el), chosen(el, 'fan-speed')]).toEqual(['4', '1']);
    await wait(200);
    expect(sent()).toEqual(['number.set_value number.power 5']);
    await wait(200);
    expect(sent()).toEqual([
      'number.set_value number.power 5',
      'number.set_value number.fan 1',
    ]);
    await now();
    expect(toasts(el)).toEqual([
      'success Power level changed',
      'success Fan speed changed',
    ]);
  });

  it('is sent as a number of the range, to the domain of the entity', async () => {
    const config = {number_power_level: OTHER};
    const el = await stove(
      {[OTHER]: {state: '0', attributes: range(0, 1, 0.1)}},
      config
    );
    await choose(el, '3');
    await wait(400);
    expect(sent()).toEqual(['input_number.set_value input_number.other 0.3']);
  });

  it('can be the first value', async () => {
    const el = await stove();
    await choose(el, '0', 'fan-speed');
    expect(chosen(el, 'fan-speed')).toBe('0');
    await wait(400);
    expect(sent()).toEqual(['number.set_value number.fan 0']);
  });

  it.each(['-1', '5', '1.5', 'high', undefined])(
    'is ignored outside the values: %s',
    async (id) => {
      const el = await stove();
      await choose(el, id);
      expect(chosen(el)).toBe('1');
      await wait(400);
      expect(service).not.toHaveBeenCalled();
    }
  );

  it('is ignored without a detail', async () => {
    const el = await stove();
    wheel(el, 'power-level').dispatchEvent(new CustomEvent('wheel-change'));
    await wait(400);
    expect(service).not.toHaveBeenCalled();
  });

  it('stays shown until Home Assistant speaks again', async () => {
    const el = await stove();
    await choose(el, '3');
    await wait(1000);
    expect(chosen(el)).toBe('3');
    await give(el, house({[POWER]: {state: '4'}}));
    expect(chosen(el)).toBe('3');
    await give(el, house({[POWER]: {state: '1'}}));
    expect(chosen(el)).toBe('0');
  });

  it('goes back to the state once sent, whatever Home Assistant says next', async () => {
    const hass = house();
    const el = await open(BOTH, hass);
    await choose(el, '3');
    await wait(400);
    await give(el, {
      ...hass,
      states: {...(hass.states as Raw), 'light.other': {state: 'on'}},
    });
    expect(chosen(el)).toBe('1');
  });

  it('is kept while it waits, whatever the state becomes', async () => {
    const el = await stove();
    await choose(el, '3');
    await wait(200);
    await give(el, house({[POWER]: {state: '5'}, ...stoveWith({}, 'off')}));
    expect(chosen(el)).toBe('3');
    await wait(200);
    expect(sent()).toEqual(['number.set_value number.power 4']);
  });

  it('follows the range as it is when it leaves', async () => {
    const el = await stove();
    await choose(el, '3');
    await give(
      el,
      house({[POWER]: {state: '10', attributes: range(10, 50, 10)}})
    );
    await wait(400);
    expect(sent()).toEqual(['number.set_value number.power 40']);
  });

  it('can be made again after the first was sent', async () => {
    const el = await stove();
    await choose(el, '3');
    await wait(400);
    await choose(el, '4');
    await give(el, house());
    expect(chosen(el)).toBe('4');
    await wait(400);
    expect(sent()).toEqual([
      'number.set_value number.power 4',
      'number.set_value number.power 5',
    ]);
  });

  it('says why Home Assistant refuses it', async () => {
    service.mockRejectedValue(new Error('No answer'));
    const el = await stove();
    await choose(el, '3');
    await wait(400);
    await now();
    expect(toasts(el)).toEqual(['error No answer']);
  });

  it('is told in French to a person who reads French', async () => {
    await setLocale('fr');
    const el = await open(BOTH, house({}, 'fr'));
    await choose(el, '3');
    await choose(el, '3', 'fan-speed');
    await wait(400);
    await now();
    const off = await open(
      BOTH,
      house({[POWER]: {state: 'unknown'}, [FAN]: {state: 'unknown'}}, 'fr')
    );
    expect([
      ...toasts(el),
      wheel(off, 'power-level').title,
      wheel(off, 'fan-speed').title,
    ]).toMatchSnapshot();
  });
});

describe('a waiting choice of the stove card is dropped', () => {
  const back = house;

  it.each([
    ['its entity is lost', null],
    ['its entity reads nothing', {state: 'unavailable'}],
    [
      'its rank is just past the new range',
      {state: '1', attributes: range(1, 3, 1)},
    ],
  ])('when %s', async (_, state) => {
    const el = await stove();
    await choose(el, '3');
    await choose(el, '2', 'fan-speed');
    await give(el, house({[POWER]: state}));
    await give(el, back());
    expect([chosen(el), chosen(el, 'fan-speed')]).toEqual(['1', '2']);
    await wait(400);
    expect(sent()).toEqual(['number.set_value number.fan 2']);
  });

  it('but not when it is the last of the new range', async () => {
    const el = await stove();
    await choose(el, '2');
    await give(el, house({[POWER]: {state: '1', attributes: range(1, 3, 1)}}));
    await wait(400);
    expect(sent()).toEqual(['number.set_value number.power 3']);
  });

  it('when the card leaves the page', async () => {
    const el = await stove();
    await choose(el, '3');
    await choose(el, '1', 'fan-speed');
    el.remove();
    await wait(1000);
    expect(service).not.toHaveBeenCalled();
    document.body.appendChild(el);
    await now();
    expect([chosen(el), chosen(el, 'fan-speed')]).toEqual(['1', '3']);
  });

  it.each([
    ['none', undefined, {}],
    ['one that reads nothing', OTHER, {state: 'unknown'}],
    ['one with fewer values', OTHER, {state: '1', attributes: range(1, 3, 1)}],
  ])(
    'when a new configuration names %s',
    async (_, number_power_level, state) => {
      const el = await stove({[OTHER]: state});
      await choose(el, '3');
      configure(el, {number_power_level});
      await wait(400);
      expect(service).not.toHaveBeenCalled();
      configure(el, BOTH);
      await now();
      expect(chosen(el)).toBe('1');
    }
  );

  it('but goes to the entity a new configuration names', async () => {
    const el = await stove({[OTHER]: {state: '1', attributes: range(1, 9, 1)}});
    await choose(el, '3');
    configure(el, {number_power_level: OTHER});
    await wait(400);
    expect(sent()).toEqual(['input_number.set_value input_number.other 4']);
  });
});
