// @vitest-environment happy-dom
/** The native look of a button is removed in one place, before what each component draws. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../src/cards/hexa-tiles/sci-fi-hexa-tiles.js';
import '../../src/cards/lights/sci-fi-lights.js';
import '../../src/cards/tv/sci-fi-tv.js';
import '../../src/cards/water/sci-fi-water-management.js';

import {SciFiCardSelectButton} from '../../src/components/buttons/sf-button-card-select.js';
import {SciFiCardButton} from '../../src/components/buttons/sf-button-card.js';
import {SciFiButton} from '../../src/components/buttons/sf-button.js';
import {SciFiHexaRow} from '../../src/components/sf-hexa-row.js';
import {bareButtonStyles} from '../../src/styles/bare-button.js';
import {makeMockEntity, makeMockHass} from '../fixtures/mock-hass.js';
import {settle} from '../helpers/keyboard.js';
import {mountCard, twoFloors} from '../helpers/two-floors.js';
import {flattenStyles, foldCss} from './css-equivalence.js';

/** A card, by its tag: its sheet is read on the element it registers. */
const card = (tag: string) => customElements.get(tag) as {styles?: unknown};

/** Each sheet that turns an element into a native button, with the first rule of its own that styles it. */
const CONVERTED: Array<[string, {styles?: unknown}, string[]]> = [
  ['sf-button', SciFiButton, ['.btn {']],
  ['sf-button-card', SciFiCardButton, ['.btn {']],
  [
    'sf-button-card-select',
    SciFiCardSelectButton,
    ['.btn {', '.items .item {'],
  ],
  ['sf-hexa-row', SciFiHexaRow, ['.cell']],
  ['sci-fi-lights', card('sci-fi-lights'), ['.floor-hexa {', '.area-hexa {']],
  [
    'sci-fi-water-management',
    card('sci-fi-water-management'),
    ['.floor-hexa {'],
  ],
  ['sci-fi-tv', card('sci-fi-tv'), ['.source-hexa {']],
  ['sci-fi-hexa-tiles', card('sci-fi-hexa-tiles'), ['.hexa-tile {']],
];

const mountComponent = async (
  tag: string,
  props: Record<string, unknown>
): Promise<HTMLElement> => {
  const el = Object.assign(document.createElement(tag), props);
  document.body.append(el);
  await settle();
  return el;
};

const ITEMS = [{id: 'heat', text: 'Heat', icon: 'mdi:fire'}];
const CELLS = [
  {
    id: 'up',
    name: 'Up',
    state: 'off',
    selected: false,
    active: 'off',
    icon: 'mdi:home',
  },
];
const HOME = makeMockHass({
  states: {
    'media_player.tv': makeMockEntity({
      entity_id: 'media_player.tv',
      state: 'on',
    }),
    'weather.home': makeMockEntity({entity_id: 'weather.home', state: 'sunny'}),
  },
});

/** Each native button drawn over the reset: what draws it, its selector, how it is mounted. */
const WEARERS: Array<[string, string, () => Promise<HTMLElement>]> = [
  ['sf-button', '.btn', () => mountComponent('sf-button', {label: 'Next'})],
  [
    'sf-button-card',
    '.btn',
    () => mountComponent('sf-button-card', {text: 'On'}),
  ],
  [
    'sf-button-card-select',
    '.btn',
    () => mountComponent('sf-button-card-select', {items: ITEMS}),
  ],
  [
    'sf-button-card-select',
    '.item',
    () => mountComponent('sf-button-card-select', {items: ITEMS}),
  ],
  ['sf-hexa-row', '.cell', () => mountComponent('sf-hexa-row', {cells: CELLS})],
  [
    'sci-fi-lights',
    '.floor-hexa',
    () => mountCard('sci-fi-lights', twoFloors('light', 'on')),
  ],
  [
    'sci-fi-lights',
    '.area-hexa',
    () => mountCard('sci-fi-lights', twoFloors('light', 'on')),
  ],
  [
    'sci-fi-water-management',
    '.floor-hexa',
    () => mountCard('sci-fi-water-management', twoFloors('switch', 'on')),
  ],
  [
    'sci-fi-tv',
    '.source-hexa',
    () =>
      mountCard('sci-fi-tv', HOME, {
        entity: 'media_player.tv',
        sources: ['HDMI 1'],
      }),
  ],
  [
    'sci-fi-hexa-tiles',
    '.weather-tile',
    () =>
      mountCard('sci-fi-hexa-tiles', HOME, {
        tiles: [],
        weather: {
          activate: true,
          weather_entity: 'weather.home',
          link: '/meteo',
        },
      }),
  ],
];

afterEach(() => {
  document.body.replaceChildren();
});

/** Every value a rule gives to a property, in the order it is written: a fallback list is not folded. */
function declared(css: string, selector: string, property: string): string[] {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return start < 0
    ? []
    : body
        .split(';')
        .map((d) => d.split(':'))
        .filter(([p]) => p?.trim() === property)
        .map(([, v]) => v!.trim());
}

describe('the reset of the native buttons', () => {
  it('neutralises, with one class, everything a browser gives to a button', () => {
    const rules = foldCss(bareButtonStyles.cssText);
    expect(Object.keys(rules)).toEqual(['.bare']);
    expect(rules['.bare']).toMatchObject({
      appearance: 'none',
      margin: '0',
      padding: '0',
      border: 'none',
      background: 'none',
      font: 'inherit',
      color: 'inherit',
      'letter-spacing': 'inherit',
      'text-transform': 'inherit',
      'text-align': 'inherit',
      'text-shadow': 'inherit',
      cursor: 'inherit',
      transition: 'none',
      'box-sizing': 'content-box',
    });
    expect(rules['.bare']).not.toHaveProperty('outline');
  });

  it.each(CONVERTED)('comes before what %s draws', (_tag, component, own) => {
    const css = flattenStyles(component.styles);
    const reset = css.indexOf(bareButtonStyles.cssText);
    expect(reset).toBeGreaterThan(-1);
    for (const rule of own) {
      expect(css.indexOf(rule), rule).toBeGreaterThan(reset);
    }
  });

  it.each(WEARERS)(
    'is worn by each button %s draws as %s',
    async (_tag, selector, draw) => {
      const buttons = [
        ...(await draw()).shadowRoot!.querySelectorAll(selector),
      ];
      expect(buttons.length).toBeGreaterThan(0);
      for (const button of buttons) {
        expect(button.localName).toBe('button');
        expect([...button.classList]).toContain('bare');
      }
    }
  );

  it('leaves a shared button as wide as its host', () => {
    const css = flattenStyles(SciFiButton.styles);
    expect(declared(css, '.btn', 'width')).toEqual([
      '-webkit-fill-available',
      '-moz-available',
      'stretch',
    ]);
    expect(css.indexOf('.btn-border {')).toBeGreaterThan(css.indexOf('.btn {'));
    expect(declared(css, '.btn-border', 'width')).toEqual([
      'var(--sf-icon-size-sm, 16px)',
    ]);
    expect(
      foldCss(flattenStyles(SciFiCardSelectButton.styles))['.btn']!['width']
    ).toBe('stretch');
  });
});
