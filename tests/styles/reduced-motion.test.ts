// @vitest-environment happy-dom
/** Nothing of the bundle moves when the system asks for reduced motion. */
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../src/sci-fi.js';

import {PowerChart} from '../../src/cards/plugs/power-chart.js';
import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {flattenStyles, foldCss} from './css-equivalence.js';

const drawn = vi.hoisted(() => [] as Array<{options: {animation: unknown}}>);
vi.mock('chart.js/auto', () => ({
  default: class {
    constructor(_: unknown, config: {options: {animation: unknown}}) {
      drawn.push(config);
    }
    destroy() {}
  },
}));

const REDUCED = '@media (prefers-reduced-motion: reduce)';

const tags = readdirSync('src', {recursive: true, encoding: 'utf8'})
  .filter((file) => file.endsWith('.ts'))
  .flatMap((file) => {
    const source = readFileSync(join('src', file), 'utf8');
    const named = /const TAG = '([^']+)'/.exec(source)?.[1];
    return [...source.matchAll(/@customElement\((?:'([^']+)'|TAG)\)/g)].map(
      (m) => m[1] ?? named!
    );
  });

const rulesOf = (tag: string) =>
  foldCss(
    flattenStyles(
      (customElements.get(tag) as unknown as {styles?: unknown} | undefined)
        ?.styles
    )
  );

const moves = (tag: string): boolean =>
  Object.values(rulesOf(tag)).some((rule) =>
    [rule['animation'], rule['transition']].some(
      (v) => v !== undefined && !v.startsWith('none')
    )
  );

describe('reduced motion', () => {
  const moving = tags.filter(moves);

  it('finds the elements that move', () => {
    expect(tags.filter((tag) => !customElements.get(tag))).toEqual([]);
    expect(moving).toEqual(
      expect.arrayContaining([
        'sci-fi-tv',
        'sci-fi-vacuum',
        'sf-toast',
        'sf-editor-accordion',
      ])
    );
  });

  it.each(moving)('%s stops', (tag) => {
    const still = rulesOf(tag);
    for (const selector of ['*', '*::before', '*::after']) {
      expect(still[`${REDUCED} :: ${selector}`], selector).toEqual({
        animation: 'none !important',
        transition: 'none !important',
        'scroll-behavior': 'auto !important',
      });
    }
  });

  it('leaves in its place what its animation was placing', () => {
    expect(
      rulesOf('sci-fi-tv')[`${REDUCED} :: .planet-orbit-satellite`]
    ).toEqual({transform: 'translate(32px, 0px)'});
    expect(
      rulesOf('sci-fi-vacuum')[`${REDUCED} :: .sub-header sf-icon.CLEAN`]
    ).toEqual({
      left: 'calc(50% - 20px)',
      transform: 'rotate(90deg)',
    });
  });
});

describe('motion no style sheet stops', () => {
  let reduced: boolean;
  let held: SVGSVGElement[];

  beforeEach(() => {
    held = [];
    drawn.length = 0;
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: reduced && query === '(prefers-reduced-motion: reduce)',
        }) as MediaQueryList
    );
    vi.spyOn(SVGSVGElement.prototype, 'pauseAnimations').mockImplementation(
      function (this: SVGSVGElement) {
        held.push(this);
      }
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as any
    );
  });
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  async function icon(name: string): Promise<any> {
    const el = document.createElement('sf-icon') as any;
    el.icon = name;
    document.body.appendChild(el);
    await el.updateComplete;
    return el;
  }

  it('an animated icon is held still, and so is the one that replaces it', async () => {
    reduced = true;
    const el = await icon('sf:rainy-day');
    expect(held).toEqual([el.querySelector('svg')]);
    el.icon = 'sf:sunny-day';
    await el.updateComplete;
    expect(held).toHaveLength(2);
    expect(held[1]).toBe(el.querySelector('svg'));
  });

  it('it is held on a frame where its drops are drawn', async () => {
    reduced = true;
    const seek = vi.spyOn(SVGSVGElement.prototype, 'setCurrentTime');
    await icon('sf:rainy-day');
    expect(seek).toHaveBeenCalledWith(0.4);
  });

  it('it moves otherwise', async () => {
    reduced = false;
    await icon('sf:rainy-day');
    expect(held).toEqual([]);
  });

  it.each([
    [true, false],
    [false, true],
  ])(
    'reduced motion %s: the chart of the plugs is animated: %s',
    (asked, animated) => {
      reduced = asked;
      new PowerChart().show(document.createElement('div'), {
        status: 'loaded',
        datasets: [],
        labels: [],
      });
      expect(drawn).toHaveLength(1);
      expect(Boolean(drawn[0]!.options.animation)).toBe(animated);
    }
  );

  it('no weather icon of a card moves', async () => {
    reduced = true;
    const el = document.createElement('sci-fi-weather') as any;
    el.setConfig({
      type: 'custom:sci-fi-weather',
      weather_entity: 'weather.home',
    });
    el.hass = makeMockHass({
      states: {
        'weather.home': makeMockEntity({
          entity_id: 'weather.home',
          state: 'sunny',
        }),
      },
    });
    document.body.appendChild(el);
    await el.updateComplete;
    await new Promise((resolve) => setTimeout(resolve, 0));
    const moving = [...el.shadowRoot.querySelectorAll('svg')].filter((svg) =>
      (svg as Element).querySelector('[repeatCount="indefinite"]')
    );
    expect(moving.length).toBeGreaterThan(0);
    expect(
      moving.filter((svg) => !held.includes(svg as SVGSVGElement))
    ).toEqual([]);
  });
});
