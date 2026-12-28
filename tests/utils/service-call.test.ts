// @vitest-environment happy-dom
/** Calling a service from a card, and what the user reads when it fails. */
import {globSync, readFileSync} from 'node:fs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {toggleEco} from '../../src/cards/stove/stove-commands.js';
import {toggleRequest} from '../../src/cards/water/water-entity-row.js';
import {setLocale} from '../../src/locales/localization.js';
import {errorMessage} from '../../src/utils/error-message.js';
import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';

const REJECTION = {code: 'service_validation_error', message: 'Device offline'};
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const TEMPERATURE = {id: 'climate.a', temperature: 20};
/** For each card, one of its actions as its handler receives it. */
const ACTIONS: Array<[string, Record<string, unknown>, (el: any) => void]> = [
  ['sci-fi-climates', {}, (el) => el._changeTemperature({detail: TEMPERATURE})],
  [
    'sci-fi-climates',
    {},
    (el) => el._changeHvacMode({detail: {id: 'climate.a', mode: 'heat'}}),
  ],
  [
    'sci-fi-climates',
    {},
    (el) => el._changePresetMode({detail: {id: 'climate.a', mode: 'eco'}}),
  ],
  ['sci-fi-lights', {}, (el) => el._toggleLight('light.a', true)],
  [
    'sci-fi-plugs',
    {devices: [{device_id: 'p', entity_id: 'switch.a'}]},
    (el) => el._onLockToggle('switch.a'),
  ],
  [
    'sci-fi-stove',
    {entity: 'climate.a'},
    (el) => toggleEco('switch.a', el._call),
  ],
  ['sci-fi-tv', {entity: 'media_player.a'}, (el) => el._handleMuteClick()],
  [
    'sci-fi-vacuum',
    {vacuums: [{entity: 'vacuum.a'}]},
    (el) => el._callAction('vacuum.a', 'start'),
  ],
  ['sci-fi-vehicles', {vehicles: [{id: 'v'}]}, (el) => el._stopAc({id: 'v'})],
  [
    'sci-fi-water-management',
    {},
    (el) => el._request(toggleRequest('switch.a', true)),
  ],
];
const STATES = {
  'climate.a': 'heat',
  'light.a': 'on',
  'switch.a': 'on',
  'media_player.a': 'on',
  'vacuum.a': 'docked',
};

function cardWith(
  tag: string,
  config: Record<string, unknown>,
  callService: any
): {el: any; addMessage: any} {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag}`, ...config});
  el.hass = makeMockHass({
    language: 'en',
    callService,
    states: Object.fromEntries(
      Object.entries(STATES).map(([id, state]) => [
        id,
        makeMockEntity({entity_id: id, state}),
      ])
    ),
  });
  const addMessage = vi.fn();
  vi.spyOn(el, 'shadowRoot', 'get').mockReturnValue({
    querySelector: () => ({addMessage}),
  });
  return {el, addMessage};
}

describe('service calls of the cards', () => {
  beforeEach(() => setLocale('en'));
  afterEach(async () => {
    vi.restoreAllMocks();
    await setLocale('fr');
  });

  it.each(ACTIONS)(
    '%s shows the message of the object Home Assistant rejects with (%#)',
    async (tag, config, act) => {
      const {el, addMessage} = cardWith(
        tag,
        config,
        vi.fn().mockRejectedValue(REJECTION)
      );
      act(el);
      await settle();
      expect(addMessage.mock.calls).toEqual([['Device offline', true]]);
    }
  );

  it.each(ACTIONS)(
    '%s never shows an empty or a technical text (%#)',
    async (tag, config, act) => {
      const {el, addMessage} = cardWith(
        tag,
        config,
        vi.fn().mockRejectedValue({code: 3})
      );
      act(el);
      await settle();
      expect(addMessage.mock.calls).toEqual([['Action failed', true]]);
    }
  );

  it('a success is announced only when the card has something to say', async () => {
    const lights = cardWith('sci-fi-lights', {}, vi.fn().mockResolvedValue({}));
    lights.el._toggleLight('light.a', true);
    const tv = cardWith(
      'sci-fi-tv',
      {entity: 'media_player.a'},
      vi.fn().mockResolvedValue({})
    );
    tv.el._handleMuteClick();
    await settle();
    expect(lights.addMessage.mock.calls).toEqual([['Light turned off', false]]);
    expect(tv.addMessage).not.toHaveBeenCalled();
  });

  it.each([
    [true, 'Turned off'],
    [false, 'Turned on'],
  ])('the water card, switched from %s, says %s', async (isOn, text) => {
    const {el, addMessage} = cardWith(
      'sci-fi-water-management',
      {},
      vi.fn().mockResolvedValue({})
    );
    el._request(toggleRequest('switch.a', isOn));
    await settle();
    expect(addMessage.mock.calls).toEqual([[text, false]]);
  });

  it('a key of the TV remote that fails is shown as an error', async () => {
    const config = {entity: 'media_player.a', remote_entity: 'remote.a'};
    const {el, addMessage} = cardWith(
      'sci-fi-tv',
      config,
      vi.fn().mockRejectedValue(REJECTION)
    );
    el._handleDpadClick('up');
    await settle();
    expect(addMessage.mock.calls).toEqual([['Remote command failed', true]]);
  });

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])(
    'the bridge forwards a message whose error flag is %s as %s',
    (error, shown) => {
      const {el, addMessage} = cardWith('sci-fi-bridge', {}, vi.fn());
      el._onBridgeToast(
        new CustomEvent('bridge-toast', {detail: {message: 'Text', error}})
      );
      expect(addMessage.mock.calls).toEqual([['Text', shown]]);
    }
  );

  it('a card without a toast ignores the message', async () => {
    const {el} = cardWith(
      'sci-fi-lights',
      {},
      vi.fn().mockRejectedValue(REJECTION)
    );
    vi.spyOn(el, 'shadowRoot', 'get').mockReturnValue({
      querySelector: () => null,
    });
    await expect(
      el._callService('light', 'turn_on', {})
    ).resolves.toBeUndefined();
  });

  it('no card drives its toast on its own', () => {
    const cards = globSync('src/cards/**/*.ts');
    expect(cards.length).toBeGreaterThan(20);
    expect(
      cards.filter((file) =>
        /querySelector[^;]*'sf-toast'/.test(readFileSync(file, 'utf8'))
      )
    ).toEqual([]);
  });
});

describe('errorMessage', () => {
  beforeEach(() => setLocale('en'));
  afterEach(() => setLocale('fr'));

  it.each([
    [new Error('boom'), 'boom'],
    [REJECTION, 'Device offline'],
    ['plain text', 'plain text'],
  ])('reads %o', (err, expected) => {
    expect(errorMessage(err)).toBe(expected);
  });

  it.each([
    [{}],
    [{message: ''}],
    [{message: {nested: true}}],
    [new Error('  ')],
    [3],
    [null],
    [undefined],
    [''],
  ])('says the action failed for %o', (err) => {
    expect(errorMessage(err)).toBe('Action failed');
  });
});
