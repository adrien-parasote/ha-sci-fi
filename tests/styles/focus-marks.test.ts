// @vitest-environment happy-dom
/** Where the keyboard is, as the sheets draw it: nothing here measures a drawn page. */
import {describe, expect, it} from 'vitest';

import '../../src/cards/hexa-tiles/sci-fi-hexa-tiles.js';
import '../../src/cards/lights/sci-fi-lights.js';
import '../../src/cards/tv/sci-fi-tv.js';
import '../../src/cards/water/sci-fi-water-management.js';

import {SciFiCardSelectButton} from '../../src/components/buttons/sf-button-card-select.js';
import {SciFiCardButton} from '../../src/components/buttons/sf-button-card.js';
import {SciFiButton} from '../../src/components/buttons/sf-button.js';
import {SciFiHexaRow} from '../../src/components/sf-hexa-row.js';
import {SciFiHexaTile} from '../../src/components/sf-hexa-tile.js';
import {type FoldedCss, flattenStyles, foldCss} from './css-equivalence.js';

const rulesOf = (component: {styles?: unknown}): FoldedCss =>
  foldCss(flattenStyles(component.styles));
/** The one rule that answers `test`, told by its selector. */
function only(
  rules: FoldedCss,
  test: (selector: string) => boolean
): Record<string, string> {
  const found = Object.entries(rules).filter(([selector]) => test(selector));
  expect(found.map(([selector]) => selector)).toHaveLength(1);
  return found[0]![1];
}

describe('the focus marks', () => {
  it.each([
    ['sf-button', SciFiButton],
    ['sf-button-card', SciFiCardButton],
    ['sf-button-card-select', SciFiCardSelectButton],
    ['sf-hexa-row', SciFiHexaRow],
  ])('%s shows them to the keyboard only', (_tag, component) => {
    const rules = rulesOf(component);
    expect(rules['button:focus-visible']).toEqual({
      outline: '2px solid var(--sf-primary)',
      'outline-offset': '2px',
    });
    expect(
      Object.keys(rules).filter((selector) =>
        /:focus(?!-visible)/.test(selector)
      )
    ).toEqual([]);
    const erased = Object.entries(rules).filter(
      ([selector, rule]) =>
        !selector.includes(':focus-visible') && 'outline' in rule
    );
    expect(erased).toEqual([]);
  });

  it('a list item draws its outline inside the list', () => {
    const rule = only(
      rulesOf(SciFiCardSelectButton),
      (s) => s.includes('.item') && s.includes(':focus-visible')
    );
    expect(rule).toMatchObject({
      outline: '2px solid var(--sf-primary)',
      'outline-offset': '-2px',
    });
  });

  it('a cell of the hexagon row lights its own border instead of an outline', () => {
    const rules = rulesOf(SciFiHexaRow);
    expect(only(rules, (s) => /\.cell:focus-visible$/.test(s))).toMatchObject({
      outline: 'none',
    });
    expect(
      only(rules, (s) => /\.cell:focus-visible.*sf-hexa-tile$/.test(s))
    ).toMatchObject({
      '--sf-hexa-border-width': '10px',
      '--sf-hexa-border': 'var(--sf-primary)',
    });
  });

  it('the hexagon takes the width it is given in every state, else the one it always had', () => {
    const rules = rulesOf(SciFiHexaTile);
    const widths = Object.entries(rules).filter(
      ([selector, rule]) =>
        selector.endsWith('.border') && 'stroke-width' in rule
    );
    expect(
      Object.fromEntries(
        widths.map(([selector, rule]) => [selector, rule['stroke-width']])
      )
    ).toEqual({
      '.hexa svg .border': 'var(--sf-hexa-border-width, 5px)',
      '.item-on svg .border': 'var(--sf-hexa-border-width, 2.5px)',
    });
    expect(rules[':host']!['--custom-border']).toMatch(
      /^var\(--sf-hexa-border,/
    );
    expect(rules['.hexa svg .border']!['stroke']).toBe('var(--custom-border)');
    expect(rules['.item-on svg .border']!['stroke']).toBe(
      'var(--sf-primary, #00d2ff)'
    );
  });
});

/** Classes, attributes and pseudo-classes of a selector: no rule of a hexagon has an id, nor differs by its elements alone. */
const weight = (selector: string): number =>
  (selector.match(/[.[]|:(?!:|not\()/g) ?? []).length;

/** Whether `a` wins over `b` in the cascade, by its weight, then by its place in the sheet. */
function outranks(rules: FoldedCss, a: string, b: string): boolean {
  const order = Object.keys(rules);
  return (
    weight(a) > weight(b) ||
    (weight(a) === weight(b) && order.indexOf(a) > order.indexOf(b))
  );
}

/** The hexagons the cards draw: card, class, width when focused, width when selected, colour when focused. */
const HEXAGONS: Array<[string, string, number, number, string]> = [
  ['sci-fi-lights', '.floor-hexa', 5, 2.5, 'var(--sf-primary, #00d2ff)'],
  ['sci-fi-lights', '.area-hexa', 5, 2.5, 'var(--sf-primary, #00d2ff)'],
  [
    'sci-fi-water-management',
    '.floor-hexa',
    5,
    2.5,
    'var(--sf-primary, #00d2ff)',
  ],
  [
    'sci-fi-tv',
    '.source-hexa',
    4,
    2,
    'var(--sf-glow-cyan, hsl(190, 100%, 50%))',
  ],
  ['sci-fi-hexa-tiles', '.weather-tile', 5, 2.5, 'var(--sf-primary, #00d2ff)'],
];

describe('the focus marks of the hexagons a card draws', () => {
  it.each(HEXAGONS)(
    '%s %s lights its own border, thicker than in any state',
    (tag, hexagon, focusedWidth, selectedWidth, colour) => {
      const rules = rulesOf(customElements.get(tag) as {styles?: unknown});
      // The weather tile takes the active and inactive rules of every tile, never those of a quick action.
      const ofHexagon = (s: string) =>
        s.includes(hexagon) ||
        (hexagon === '.weather-tile' && s.startsWith('.hexa-tile[data-active'));
      const isFocus = (s: string) => s.includes(':focus-visible');
      expect(
        only(rules, (s) => s.endsWith(`${hexagon}:focus-visible`))
      ).toMatchObject({outline: 'none'});

      const border = Object.keys(rules).filter(
        (s) => ofHexagon(s) && s.endsWith('.hexa-border')
      );
      const setting = (property: string, focus: boolean) =>
        border.filter((s) => isFocus(s) === focus && property in rules[s]!);
      const [width, ...otherWidths] = setting('stroke-width', true);
      expect(otherWidths).toEqual([]);
      expect(rules[width!]!['stroke-width']).toBe(`${focusedWidth}px`);

      const states = setting('stroke-width', false);
      const widths = states.map((s) => parseFloat(rules[s]!['stroke-width']!));
      expect(Math.max(...widths)).toBe(selectedWidth);
      expect(focusedWidth).toBeGreaterThanOrEqual(2 * selectedWidth);
      expect(states.filter((s) => !outranks(rules, width!, s))).toEqual([]);

      const [stroke, ...otherStrokes] = setting('stroke', true);
      expect(otherStrokes).toEqual([]);
      expect(rules[stroke!]!['stroke']).toBe(colour);
      const alerts = setting('stroke', false).filter((s) =>
        s.includes('data-alert-level')
      );
      expect(alerts).toHaveLength(hexagon === '.weather-tile' ? 3 : 0);
      expect(
        alerts.filter((s) => !outranks(rules, s, stroke!)),
        'the colour of an alert stays'
      ).toEqual([]);
      const selected = setting('stroke', false).filter(
        (s) => !alerts.includes(s) && !s.includes(':hover')
      );
      expect(selected.filter((s) => !outranks(rules, stroke!, s))).toEqual([]);
    }
  );
});
