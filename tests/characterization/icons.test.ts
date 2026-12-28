// @vitest-environment happy-dom
/**
 * What `<sf-icon>` and `<sci-icon>` draw on a page where Home Assistant's `ha-icon` is registered.
 */
import {
  type MockInstance,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import '../../src/components/sf-icon/sf-iconset.js';
import '../../src/components/sf-icon/sci-icon.js';

import CUSTOM_ICONS from '../../src/components/sf-icon/data/sf-icons.js';

type Icon = HTMLElement & {icon: string; updateComplete: Promise<unknown>};
type IconMap = Record<string, unknown>;

const HELP_CIRCLE = /^M11\.5,2C6\.81,2/;
const icons = (): Record<string, IconMap> =>
  (window as unknown as {customIcons: Record<string, IconMap>}).customIcons;

let warn: MockInstance;

const settle = async (el: Icon): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
};

async function draw(icon: string, tag = 'sf-icon'): Promise<Icon> {
  const el = document.createElement(tag) as Icon;
  el.icon = icon;
  document.body.appendChild(el);
  await settle(el);
  return el;
}

async function change(el: Icon, icon: string): Promise<void> {
  el.icon = icon;
  await settle(el);
}

const path = (el: Icon): string | null =>
  el.querySelector('svg > path')?.getAttribute('d') ?? null;
const handedOver = (el: Icon): string | undefined =>
  (el.querySelector('ha-icon') as {icon?: string} | null)?.icon;

beforeAll(() => {
  if (!customElements.get('ha-icon'))
    customElements.define('ha-icon', class extends HTMLElement {});
});

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe.each(['sf-icon', 'sci-icon'])('%s', (tag) => {
  it('hands an mdi: name to ha-icon, at the size and in the colour asked for', async () => {
    const el = await draw('mdi:home', tag);
    expect(handedOver(el)).toBe('mdi:home');
    expect(
      el
        .querySelector('ha-icon')!
        .getAttribute('style')!
        .replace(/\s+/g, ' ')
        .trim()
    ).toBe(
      '--mdc-icon-size: var(--icon-width, 24px); width: var(--icon-width, 24px); height: var(--icon-height, 24px); color: var(--icon-color, currentColor); display: inline-block;'
    );
    expect(el.querySelector('svg')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('draws a static icon in one svg of its own class', async () => {
    const el = await draw('sci:stove', tag);
    const svg = el.querySelector('svg')!;
    expect(path(el)).toBe(CUSTOM_ICONS.stove);
    expect([
      svg.getAttribute('class'),
      svg.getAttribute('viewBox'),
      svg.getAttribute('aria-hidden'),
    ]).toEqual([tag, '0 0 24 24', 'true']);
    expect(svg.getAttribute('style')).toBe(
      'width:var(--icon-width,24px);height:var(--icon-height,24px);fill:var(--icon-color,currentColor);display:block;'
    );
    expect(el.querySelector('ha-icon')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns under its own name about a namespace it does not know, and draws the help circle', async () => {
    const el = await draw('foo:bar', tag);
    expect(path(el)).toMatch(HELP_CIRCLE);
    expect(warn.mock.calls).toEqual([
      [`[${tag}] Unknown icon namespace 'foo'`],
    ]);
    (el as unknown as {requestUpdate(): void}).requestUpdate();
    await settle(el);
    expect(path(el)).toMatch(HELP_CIRCLE);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('the names', () => {
  it('sf: and sci: name the same static icons, drawn from the first draw', async () => {
    const el = document.createElement('sf-icon') as Icon;
    el.icon = 'sf:stove';
    document.body.appendChild(el);
    await el.updateComplete;
    expect(path(el)).toBe(CUSTOM_ICONS.stove);
  });

  it.each(['sci:clear-day', 'sf:clear-day'])(
    '%s draws the animated weather icon',
    async (name) => {
      const el = await draw(name);
      expect(el.querySelector('svg circle')?.getAttribute('r')).toBe('84');
      expect(el.querySelector('svg.sf-icon')).toBeNull();
    }
  );

  it.each(['noprefix', 'sci:', ':stove'])(
    '%s, half a name, draws the help circle in silence',
    async (name) => {
      expect(path(await draw(name))).toMatch(HELP_CIRCLE);
      expect(warn).not.toHaveBeenCalled();
    }
  );

  it('an empty name draws nothing', async () => {
    const el = await draw('');
    expect(el.children).toHaveLength(0);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('a name that changes', () => {
  it('goes from one source to the other and back', async () => {
    const el = await draw('sci:stove');
    await change(el, 'mdi:home');
    expect([handedOver(el), path(el)]).toEqual(['mdi:home', null]);
    await change(el, 'mdi:fire');
    expect(handedOver(el)).toBe('mdi:fire');
    await change(el, 'sci:clear-day');
    expect([
      handedOver(el),
      el.querySelector('svg circle')?.getAttribute('r'),
    ]).toEqual([undefined, '84']);
    await change(el, 'foo:bar');
    expect(path(el)).toMatch(HELP_CIRCLE);
    await change(el, 'sci:stove');
    expect(path(el)).toBe(CUSTOM_ICONS.stove);
  });

  it('emptied, clears an mdi: icon and keeps the svg of the others', async () => {
    const mdi = await draw('mdi:home');
    await change(mdi, '');
    expect(mdi.children).toHaveLength(0);
    const own = await draw('sci:stove');
    await change(own, '');
    expect(path(own)).toBe(CUSTOM_ICONS.stove);
  });
});

describe('the paths other scripts add to window.customIcons', () => {
  afterEach(() => {
    delete icons().other;
    delete icons().text;
    delete icons().sci!.added;
  });

  it('draws them, a name holding a colon included', async () => {
    icons().other = {own: 'M1 1', 'a:b': 'M2 2'};
    icons().sci!.added = 'M3 3';
    for (const [name, d] of [
      ['other:own', 'M1 1'],
      ['other:a:b', 'M2 2'],
      ['sci:added', 'M3 3'],
    ] as const) {
      expect(path(await draw(name))).toBe(d);
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('never replace a built-in icon', async () => {
    const map = icons().sci!;
    const before = map.stove;
    map.stove = 'M9 9';
    try {
      expect(path(await draw('sci:stove'))).toBe(CUSTOM_ICONS.stove);
    } finally {
      map.stove = before;
    }
  });

  it('draws the help circle for what is no path of theirs', async () => {
    icons().other = {empty: '', object: {strings: ['<b></b>'], values: []}};
    icons().text = 'abc' as unknown as IconMap;
    for (const name of [
      'other:empty',
      'other:object',
      'other:toString',
      'text:0',
      'constructor:name',
      'sci:constructor',
    ]) {
      expect([name, path(await draw(name))]).toEqual([
        name,
        expect.stringMatching(HELP_CIRCLE),
      ]);
    }
  });

  it('finds the static paths again after another script dropped them', async () => {
    delete icons().sf;
    delete icons().sci!.stove;
    await draw('sci:stove');
    expect([icons().sf!.stove, icons().sci!.stove]).toEqual([
      CUSTOM_ICONS.stove,
      CUSTOM_ICONS.stove,
    ]);
    expect(typeof icons().sci!.getIcon).toBe('function');
  });

  it('are seeded once: a path another script changed stays as it left it', async () => {
    const map = icons().sf!;
    const before = map.landspeeder;
    map.landspeeder = 'M9 9';
    await draw('sf:stove');
    expect(map.landspeeder).toBe('M9 9');
    map.landspeeder = before;
  });
});
