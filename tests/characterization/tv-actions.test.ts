// @vitest-environment happy-dom
/** What the buttons and the sources of the tv card ask of Home Assistant. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {type Raw, toasts} from './plugs-page.js';
import {
  CAST,
  FULL,
  REMOTE,
  SOUND,
  TV,
  actions,
  calls,
  click,
  home,
  open,
  read,
  setUpCalls,
  tearDownCalls,
  tv,
} from './tv-page.js';
import {type Card, all, setUpPage, text} from './workbench-page.js';

const MUTE = '[data-key="volume_mute"]';
const POWER = '.header-power';
const KEYS = [
  ['up', 'Up'],
  ['down', 'Down'],
  ['left', 'Left'],
  ['right', 'Right'],
  ['confirm', 'Confirm'],
  ['back', 'Back'],
  ['home', 'Home'],
  ['menu', 'Menu'],
] as const;
const button = (key: string): string => `[data-key="${key}"]`;
const go = (path: string): Raw => ({
  action: 'navigate',
  navigation_path: path,
});
/** What the card hands to Home Assistant for an action. */
const tapped = (tap_action: unknown): Raw => ({
  config: {tap_action},
  action: 'tap',
});
const refused = {
  service: vi.fn().mockRejectedValue({message: 'Out of reach'}),
};

beforeEach(async () => {
  await setUpPage();
  setUpCalls();
});
afterEach(() => {
  tearDownCalls();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the keys of the remote control', () => {
  it.each(KEYS)('%s sends %s to the remote', async (key, command) => {
    const el = await open();
    await click(el, button(key));
    expect(calls).toEqual([
      `remote.send_command {"entity_id":"${REMOTE}","command":"${command}"}`,
    ]);
    expect(actions).toEqual([]);
    expect(toasts(el)).toEqual([]);
  });

  it.each(KEYS)('%s runs its own action when it has one', async (key) => {
    const el = await open({...FULL, custom_actions: {[key]: go(`/${key}`)}});
    await click(el, button(key));
    expect(actions).toEqual([tapped(go(`/${key}`))]);
    expect(calls).toEqual([]);
  });

  it('confirm runs the action written under enter, for that key alone', async () => {
    const el = await open({...FULL, custom_actions: {enter: go('/enter')}});
    await click(el, button('confirm'));
    expect(actions).toEqual([tapped(go('/enter'))]);
    await click(el, button('up'));
    expect(actions).toHaveLength(1);
    expect(calls).toHaveLength(1);
  });

  it('confirm runs its own action before the one of enter', async () => {
    const custom_actions = {enter: go('/enter'), confirm: go('/confirm')};
    await click(await open({...FULL, custom_actions}), button('confirm'));
    expect(actions).toEqual([tapped(go('/confirm'))]);
  });

  it.each(KEYS)('%s does nothing without a remote', async (key) => {
    await click(await open({}), button(key));
    expect([...calls, ...actions]).toEqual([]);
  });

  it('says a command failed', async () => {
    const el = await open(FULL, home({}, refused));
    await click(el, button('up'));
    expect(toasts(el)).toEqual(['error Remote command failed']);
  });
});

describe('the mute button', () => {
  const muted = (entity: string, value: boolean): string =>
    `media_player.volume_mute {"entity_id":"${entity}","is_volume_muted":${value}}`;

  it.each([
    [true, false],
    [false, true],
    [undefined, true],
    ['true', true],
  ])('turns a mute of %j into %j', async (is_volume_muted, asked) => {
    const state = {attributes: {is_volume_muted}};
    await click(await open(FULL, home({[SOUND]: state})), MUTE);
    await click(await open({}, home({[TV]: state})), MUTE);
    expect(calls).toEqual([muted(SOUND, asked), muted(TV, asked)]);
    expect(actions).toEqual([]);
  });

  it('mutes a volume entity that is lost', async () => {
    await click(await open(FULL, home({[SOUND]: null})), MUTE);
    expect(calls).toEqual([muted(SOUND, true)]);
  });

  it('runs its own action when it has one', async () => {
    const config = {...FULL, custom_actions: {volume_mute: go('/mute')}};
    await click(await open(config), MUTE);
    expect(actions).toEqual([tapped(go('/mute'))]);
    expect(calls).toEqual([]);
  });

  it('says why Home Assistant refuses', async () => {
    const el = await open(FULL, home({}, refused));
    await click(el, MUTE);
    expect(toasts(el)).toEqual(['error Out of reach']);
  });
});

describe('the power button', () => {
  it.each([
    ['on', 'Turn Off', 'turn_off'],
    ['off', 'Turn On', 'turn_on'],
  ])('of a television %s says %s', async (state, title, service) => {
    const el = await open(FULL, home({[TV]: {state}}));
    expect(all(el, POWER)[0]!.title).toBe(title);
    await click(el, POWER);
    expect(calls).toEqual([`media_player.${service} {"entity_id":"${TV}"}`]);
    expect(actions).toEqual([]);
  });

  it('runs its own action when it has one', async () => {
    const config = {...FULL, custom_actions: {power: go('/power')}};
    await click(await open(config), POWER);
    expect(actions).toEqual([tapped(go('/power'))]);
    expect(calls).toEqual([]);
  });

  it('says why Home Assistant refuses', async () => {
    const el = await open(FULL, home({}, refused));
    await click(el, POWER);
    expect(toasts(el)).toEqual(['error Out of reach']);
  });
});

describe('the buttons of a television that is not on', () => {
  it.each([
    ['off', false],
    ['unavailable', true],
    ['unknown', true],
  ])('%s: nothing but the power may answer', async (state, power) => {
    const el = await open(FULL, home({[TV]: {state}}));
    const buttons = all(el, 'button') as HTMLButtonElement[];
    expect(buttons).toHaveLength(13);
    const [first, ...others] = buttons.map(({disabled}) => disabled);
    expect(first).toBe(power);
    expect(others).toEqual(others.map(() => true));
  });
});

describe('the sources', () => {
  const sources = (el: Card): string[] =>
    all(el, '.source-hexa').map((source) =>
      [
        source.dataset.active === 'true' ? '*' : '-',
        source.getAttribute('aria-current') ?? '',
        source.title,
        text(source),
      ].join('|')
    );
  /** The names of the sources, the active one marked. */
  const marked = (el: Card): string[] =>
    all(el, '.source-hexa').map(
      (source) =>
        `${source.dataset.active === 'true' ? '*' : ''}${text(source)}`
    );

  it.each([[[]], [undefined], [null], ['HDMI 1'], [['', null, undefined]]])(
    'draws no panel for %j',
    async (value) => {
      expect(all(await open({sources: value}), '.sources-panel')).toEqual([]);
    }
  );

  it('names what is written, and counts what has no name', async () => {
    const written = [
      'HDMI 1',
      '',
      7,
      0,
      null,
      {name: 'Films'},
      {name: ''},
      {action: 'none'},
      {name: 12},
    ];
    const el = await open({sources: written});
    expect(sources(el)).toMatchInlineSnapshot(`
      [
        "*|true|Select Source: HDMI 1|HDMI 1",
        "-||Select Source: 7|7",
        "-||Select Source: 0|0",
        "-||Select Source: Films|Films",
        "-||Select Source: Source 5|Source 5",
        "-||Select Source: Source 6|Source 6",
        "-||Select Source: 12|12",
      ]
    `);
  });

  it.each(['media_title', 'app_name', 'source', 'app_id'])(
    'marks the source that %s names, whatever its case',
    async (name) => {
      const el = await open(
        {sources: ['HDMI 1', 'Netflix', {name: 'NETFLIX'}]},
        home(tv({[name]: 'netFlix'}))
      );
      expect(marked(el)).toEqual(['HDMI 1', '*Netflix', 'NETFLIX']);
    }
  );

  it('marks the source whose media is playing', async () => {
    const playing = home(tv({app_id: 'COM.app'}));
    const other = {name: 'Other', data: {media_content_id: 'x'}};
    for (const place of ['data', 'service_data']) {
      const app = {name: 'App', [place]: {media_content_id: 'com.App'}};
      const el = await open({sources: [other, app]}, playing);
      expect(marked(el), place).toEqual(['Other', '*App']);
    }
    const both = {
      name: 'App',
      data: {media_content_id: 'x'},
      service_data: {media_content_id: 'com.app'},
    };
    expect(marked(await open({sources: [both]}, playing))).toEqual(['App']);
  });

  it('marks a source whose media is a number', async () => {
    const list = [{name: 'Five', data: {media_content_id: 5}}];
    const el = await open({sources: list}, home(tv({app_id: 5})));
    expect(marked(el)).toEqual(['*Five']);
  });

  it('marks none when nothing it knows is playing', async () => {
    const nameless = [{action: 'none'}, 'HDMI 1'];
    const silent = await open({sources: nameless}, home(tv()));
    expect(marked(silent)).toEqual(['Source 1', 'HDMI 1']);
    const other = await open({sources: nameless}, home(tv({source: 'Tuner'})));
    expect(marked(other)).toEqual(['Source 1', 'HDMI 1']);
  });

  it('marks what the app entity plays', async () => {
    const hass = home({[CAST]: {attributes: {app_name: 'films'}}});
    expect(marked(await open(FULL, hass))).toEqual([
      'HDMI 1',
      '*Films',
      'Kitchen',
    ]);
  });

  const choose = async (source: unknown, config: Raw = FULL): Promise<Card> => {
    const el = await open({...config, sources: ['First', source]});
    all(el, '.source-hexa')[1]!.click();
    await vi.advanceTimersByTimeAsync(0);
    return el;
  };

  it.each([
    ['HDMI 2', 'HDMI 2'],
    [42, '42'],
  ])('%j is chosen by its name', async (source, name) => {
    await choose(source);
    await choose(source, {});
    const asked = (id: string): string =>
      `media_player.select_source {"entity_id":"${id}","source":"${name}"}`;
    expect(calls).toEqual([asked(SOUND), asked(TV)]);
    expect(actions).toEqual([]);
  });

  const target = {entity_id: 'media_player.hall'};
  it.each([
    [
      {action: 'call-service', service: 'script.films', data: {a: 1, b: 2}},
      'script.films {"a":1,"b":2}',
    ],
    [
      {action: 'perform-action', perform_action: 'script.films', target},
      'script.films {"entity_id":"media_player.hall"}',
    ],
    [
      {
        action: 'call-service',
        service: 'script.first',
        perform_action: 'script.second',
        service_data: {entity_id: 'x', c: 3},
        target,
      },
      'script.first {"entity_id":"media_player.hall","c":3}',
    ],
    [
      {
        action: 'perform-action',
        service: 'script.films',
        data: {d: 4},
        service_data: {e: 5},
      },
      'script.films {"d":4}',
    ],
    [{action: 'call-service', service: 'script.films.more'}, 'script.films {}'],
  ])('%j calls its service', async (source, call) => {
    await choose({name: 'Films', ...source});
    expect(calls).toEqual([call]);
    expect(actions).toEqual([]);
  });

  it.each([
    {action: 'navigate', navigation_path: '/films', service: 'script.films'},
    {action: 'call-service'},
    {action: 'call-service', service: 'films'},
    {action: 'perform-action', perform_action: '.films'},
    {},
  ])('%j is left to Home Assistant', async (source) => {
    await choose({name: 'Films', ...source});
    expect(actions).toEqual([tapped({name: 'Films', ...source})]);
    expect(calls).toEqual([]);
  });

  it('says why Home Assistant refuses', async () => {
    const el = await open(FULL, home({}, refused));
    all(el, '.source-hexa')[0]!.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(toasts(el)).toEqual(['error Out of reach']);
    expect(read(el, '.dial-value')).toBe('35%');
  });

  it.each([
    ['Enter', true, true],
    ['Enter', false, false],
    [' ', true, false],
  ])(
    'the key %j, held %j: the browser is stopped %j',
    async (key, repeat, stopped) => {
      const event = new KeyboardEvent('keydown', {
        key,
        repeat,
        bubbles: true,
        cancelable: true,
      });
      all(await open(), '.source-hexa')[0]!.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(stopped);
    }
  );
});
