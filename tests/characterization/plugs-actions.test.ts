// @vitest-environment happy-dom
/** What a gesture on the plugs card asks of Home Assistant, and what the card says of it. */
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
  home,
  now,
  one,
  open,
  press,
  setUpCanvas,
  toasts,
} from './plugs-page.js';
import {type Card, all, setUpPage} from './workbench-page.js';

vi.mock('chart.js/auto', async () => ({
  default: (await import('./plugs-page.js')).DrawnChart,
}));

type Service = (domain: string, name: string, data: Raw) => Promise<unknown>;
let service: ReturnType<typeof vi.fn<Service>>;

const house = (changes: Changes = {}, language = 'en') =>
  home(changes, {service, language});
const card = (changes: Changes = {}, ...devices: Raw[]) =>
  open(devices.length > 0 ? devices : [TV], house(changes));
const image = async (el: Card): Promise<void> => {
  one(el, '.image').click();
  await now();
};
const lock = (el: Card) => one(el, 'sf-button-card');
const list = (el: Card) => one(el, 'sf-button-card-select');
const pick = async (el: Card, rank: number): Promise<void> => {
  await press(list(el));
  all(list(el), '.item')[rank]!.click();
  await now();
};
/** The event of a control, sent whether or not the control is disabled. */
const send = async (host: Element, event: string, detail?: unknown) => {
  host.dispatchEvent(new CustomEvent(event, {detail}));
  await now();
};

beforeEach(async () => {
  await setUpPage();
  setUpCanvas();
  service = vi.fn<Service>(() => Promise.resolve({}));
});
afterEach(async () => {
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('a gesture on the plugs card', () => {
  it.each([
    ['on', 'turn_off'],
    ['off', 'turn_on'],
  ])('turns over a plug that is %s, from its image', async (state, asked) => {
    const el = await card({'switch.tv': {state}});
    await image(el);
    expect(service.mock.calls).toEqual([
      ['switch', asked, {entity_id: 'switch.tv'}],
    ]);
    expect(toasts(el)).toEqual(['success done']);
  });

  it('turns over the plug that is shown', async () => {
    const el = await card({}, TV, LAMP, FAN);
    await choose(el, 1);
    await image(el);
    expect(service.mock.calls).toEqual([
      ['switch', 'turn_on', {entity_id: 'switch.lamp'}],
    ]);
  });

  it.each([
    ['on', 'turn_off'],
    ['off', 'turn_on'],
    ['unavailable', 'turn_on'],
  ])('turns over a lock that is %s', async (state, asked) => {
    const el = await card({'switch.tv_lock': {state}});
    await press(lock(el));
    expect(service.mock.calls).toEqual([
      ['switch', asked, {entity_id: 'switch.tv_lock'}],
    ]);
    expect(toasts(el)).toEqual(['success done']);
  });

  it('asks for the choice picked in a list', async () => {
    const el = await card();
    await pick(el, 1);
    expect(service.mock.calls).toEqual([
      ['select', 'select_option', {entity_id: 'select.tv_boot', option: 'off'}],
    ]);
    expect(toasts(el)).toEqual(['success done']);
  });

  it('goes by the state of the moment, not by the one on the screen', async () => {
    const el = await card();
    el.hass = house({
      'switch.tv': {state: 'off'},
      'switch.tv_lock': {state: 'off'},
    });
    one(el, '.image').click();
    one(lock(el), '.btn').click();
    await now();
    expect(service.mock.calls.map(([, name]) => name)).toEqual([
      'turn_on',
      'turn_on',
    ]);
  });

  it('says why Home Assistant refuses', async () => {
    service.mockRejectedValue(new Error('No answer'));
    const el = await card();
    await image(el);
    await press(lock(el));
    await pick(el, 0);
    expect(toasts(el)).toEqual([
      'error No answer',
      'error No answer',
      'error No answer',
    ]);
  });

  it('is told in French to a person who reads French', async () => {
    await setLocale('fr');
    const el = await open([TV], house({}, 'fr'));
    await image(el);
    await press(lock(el));
    await pick(el, 0);
    expect(toasts(el)).toMatchSnapshot();
  });
});

describe('a plug that cannot be reached', () => {
  it.each([
    ['unavailable', {'switch.tv': {state: 'unavailable'}}],
    ['unknown', {'switch.tv': {state: 'unknown'}}],
    ['lost', {'switch.tv': null}],
  ])('asks nothing of Home Assistant: %s', async (_how, changes: Changes) => {
    const el = await card(changes);
    await image(el);
    await press(lock(el));
    await press(list(el));
    expect(all(list(el), '.item')).toEqual([]);
    await send(lock(el), 'button-click');
    await send(list(el), 'button-select', {id: 'on'});
    expect(service).not.toHaveBeenCalled();
    expect(toasts(el)).toEqual([]);
  });

  it('is not turned over from an image drawn while it still answered', async () => {
    const el = await card();
    el.hass = house({'switch.tv': {state: 'unavailable'}});
    one(el, '.image').click();
    await now();
    expect(service).not.toHaveBeenCalled();
  });

  it('is a plug without an id', async () => {
    const nameless = {...TV, entity_id: ''};
    const el = await card({'': {state: 'on'}}, nameless);
    await image(el);
    expect(service).not.toHaveBeenCalled();
  });
});
