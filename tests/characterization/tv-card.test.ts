// @vitest-environment happy-dom
/** What the tv card draws from the states of the television, and when it draws it again. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {type Changes, type Raw, give} from './plugs-page.js';
import {
  CAST,
  FULL,
  REMOTE,
  SOUND,
  TV,
  configure,
  home,
  open,
  picture,
  read,
  setUpCalls,
  tearDownCalls,
  tv,
} from './tv-page.js';
import {type Card, all, now, setUpPage, text} from './workbench-page.js';

const cardText = (el: Card): string =>
  text(el.shadowRoot!.querySelector('ha-card'));
/** What the card says is playing: in its bar, then under the dial. */
const playing = (el: Card): string[] => [
  read(el, '.segment-right .segment-value'),
  read(el, '.dial-title'),
];

beforeEach(async () => {
  await setUpPage();
  setUpCalls();
});
afterEach(async () => {
  tearDownCalls();
  document.body.replaceChildren();
  await setLocale('en');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the whole tv card', () => {
  it('draws a television with every option', async () => {
    expect(picture(await open())).toMatchSnapshot();
  });

  it('draws a television alone', async () => {
    expect(picture(await open({}, home(tv())))).toMatchSnapshot();
  });

  for (const state of ['off', 'unavailable', 'unknown', 'standby']) {
    it(`draws a television ${state}`, async () => {
      const hass = home(tv({volume_level: 0.4, media_title: 'News'}, state));
      expect(picture(await open(FULL, hass))).toMatchSnapshot();
    });
    it(`draws it ${state} in French`, async () => {
      await setLocale('fr');
      const hass = home(tv({}, state), {language: 'fr'});
      expect(picture(await open({}, hass))).toMatchSnapshot();
    });
  }

  it('says the television is lost when the rest is there', async () => {
    const el = await open(FULL, home({[TV]: null}));
    expect(picture(el)).toMatchInlineSnapshot(`
      "ha-card
        div class="offline-banner" TACTICAL BRIDGE DISCONNECTED"
    `);
  });

  it('says what is missing when nothing is there', async () => {
    const el = await open(FULL, {...home(), states: {}});
    expect(cardText(el)).toContain(
      `Entity not found: ${TV}, ${SOUND}, ${REMOTE}, … (+1)`
    );
    const alone = await open({}, home({[TV]: null}));
    expect(cardText(alone)).toContain(`Entity not found: ${TV}`);
  });

  it('refuses a config without a television', () => {
    const el = document.createElement('sci-fi-tv') as Card;
    expect(() => el.setConfig({type: 'custom:sci-fi-tv'})).toThrow(
      'Missing entity configuration parameter.'
    );
    expect(() => configure(el, {entity: ''})).toThrow(
      'Missing entity configuration parameter.'
    );
  });

  it('tells Home Assistant its size, its editor and its first config', () => {
    const el = document.createElement('sci-fi-tv') as Card & {
      getCardSize(): number;
    };
    expect(el.getCardSize()).toBe(3);
    configure(el, {});
    expect(el.getCardSize()).toBe(8);
    const card = customElements.get('sci-fi-tv') as unknown as {
      getConfigElement(): HTMLElement;
      getStubConfig(): unknown;
    };
    expect(card.getConfigElement().localName).toBe('sci-fi-tv-editor');
    expect(card.getStubConfig()).toEqual({
      type: 'custom:sci-fi-tv',
      entity: 'media_player.bravia_4k_vh22',
    });
  });
});

describe('the volume the dial shows', () => {
  const LEVELS = [
    0,
    -0.1,
    0.004,
    0.01,
    0.355,
    0.5,
    1,
    1.2,
    '0.4',
    null,
    undefined,
    'loud',
  ];
  it.each(LEVELS)('draws a volume of %j', async (volume_level) => {
    const el = await open({}, home(tv({volume_level})));
    const [arc] = all(el, '.dial-active');
    const [mark] = all(el, '.dial-satellite');
    expect({
      says: read(el, '.dial-value'),
      arc: ['stroke-dasharray', 'stroke-dashoffset', 'opacity'].map((name) =>
        arc!.getAttribute(name)
      ),
      mark: ['cx', 'cy'].map((name) => mark!.getAttribute(name)),
    }).toMatchSnapshot();
  });

  it('draws the volume of a television that is off, without a mark', async () => {
    const el = await open({}, home(tv({volume_level: 0}, 'off')));
    expect(all(el, '.dial-active')[0]!.getAttribute('stroke-dashoffset')).toBe(
      String((270 / 360) * (2 * Math.PI * 75))
    );
    expect(all(el, '.dial-satellite')).toEqual([]);
  });

  const said = async (config: Raw, changes: Changes): Promise<string> =>
    read(await open(config, home(changes)), '.dial-value');
  it('reads the volume entity when there is one, the television otherwise', async () => {
    const config = {volume_entity: SOUND};
    const own = tv({volume_level: 0.2});
    expect(await said(config, own)).toBe('35%');
    expect(await said({volume_entity: ''}, own)).toBe('20%');
    expect(await said({}, own)).toBe('20%');
    expect(await said(config, {...own, [SOUND]: {attributes: {}}})).toBe('0%');
    expect(await said(config, {...own, [SOUND]: null})).toBe('0%');
  });
});

describe('what the card says is playing', () => {
  const TITLE = {media_title: 'News'};
  const APP = {app_name: 'Netflix'};
  const SOURCE = {source: 'HDMI 2'};
  const ID = {app_id: 'com.netflix'};
  const on = (attributes: Raw): Raw => ({attributes});

  it.each([
    [{...TITLE, ...APP, ...SOURCE, ...ID}, 'News'],
    [{...APP, ...SOURCE, ...ID}, 'Netflix'],
    [{...SOURCE, ...ID}, 'HDMI 2'],
    [ID, 'com.netflix'],
    [{media_title: 24}, '24'],
    [{media_title: 0}, '0'],
    [{media_title: '', app_name: null, ...SOURCE}, 'HDMI 2'],
  ])('reads %j as %s', async (attributes, expected) => {
    for (const id of [CAST, SOUND, TV]) {
      const silent = {[TV]: on({}), [SOUND]: on({}), [CAST]: on({})};
      const el = await open(FULL, home({...silent, [id]: on(attributes)}));
      expect(playing(el), id).toEqual([expected, expected]);
      el.remove();
    }
  });

  it('says nothing is playing', async () => {
    const el = await open(FULL, home(tv()));
    expect(playing(el)).toEqual(['IDLE', 'SYSTEM ONLINE']);
  });

  it.each([TITLE, APP, SOURCE, ID])(
    'reads the app entity alone as soon as it gives %j',
    async (attributes) => {
      const others = {
        media_title: 'Other',
        app_name: 'Other',
        source: 'Other',
        app_id: 'Other',
      };
      const el = await open(
        FULL,
        home({[TV]: on(others), [SOUND]: on(others), [CAST]: on(attributes)})
      );
      const [expected] = Object.values(attributes);
      expect(playing(el)).toEqual([expected, expected]);
    }
  );

  it.each([
    ['media_title', 'app_name'],
    ['app_name', 'source'],
    ['source', 'app_id'],
  ])(
    'reads %s of the television when the volume entity gives %s alone',
    async (first, second) => {
      const el = await open(
        FULL,
        home({[TV]: on({[first]: 'Mine'}), [SOUND]: on({[second]: 'Sound'})})
      );
      expect(playing(el)).toEqual(['Mine', 'Mine']);
    }
  );

  it.each(['media_title', 'app_name', 'source', 'app_id'])(
    'prefers %s of the volume entity to that of the television',
    async (name) => {
      const el = await open(
        FULL,
        home({[TV]: on({[name]: 'Mine'}), [SOUND]: on({[name]: 'Sound'})})
      );
      expect(playing(el)).toEqual(['Sound', 'Sound']);
    }
  );

  it('reads the television when the other entities are lost or not given', async () => {
    const lost = {...tv(TITLE), [SOUND]: null, [CAST]: null};
    expect(playing(await open(FULL, home(lost)))).toEqual(['News', 'News']);
    const bare = await open({app_entity: '', volume_entity: ''}, home(lost));
    expect(playing(bare)).toEqual(['News', 'News']);
  });
});

describe('the tv card is drawn again', () => {
  it.each([
    [TV, {state: 'off'}, '.dial-value', 'OFF'],
    [SOUND, {attributes: {volume_level: 0.8}}, '.dial-value', '80%'],
    [CAST, {attributes: {media_title: 'Song'}}, '.dial-title', 'Song'],
  ])('when %s changes', async (id, state, selector, expected) => {
    const el = await open();
    await give(el, home({[id]: state}));
    expect(read(el, selector)).toBe(expected);
  });

  it('when its config changes', async () => {
    const el = await open({name: 'One'});
    configure(el, {name: 'Two'});
    await now();
    expect(read(el, '.header-text')).toBe('Two');
  });
});
