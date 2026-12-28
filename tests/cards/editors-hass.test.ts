// @vitest-environment happy-dom
/** Every card editor reads back the hass it was given, and hands it to the inputs that need it. */
import {afterEach, describe, expect, it} from 'vitest';

import '../../src/sci-fi.js';

import type {SciFiBaseEditor} from '../../src/utils/base-editor.js';
import {makeMockHass} from '../fixtures/mock-hass.js';

const CARDS = [
  'bridge',
  'climates',
  'hexa-tiles',
  'lights',
  'plugs',
  'stove',
  'tv',
  'vacuum',
  'vehicles',
  'water-management',
  'weather',
];

const editorOf = (card: string): SciFiBaseEditor =>
  document.createElement(`sci-fi-${card}-editor`) as SciFiBaseEditor;

describe('card editors and hass', () => {
  afterEach(() => document.body.replaceChildren());

  it.each(CARDS)('the %s editor reads back the hass it was given', (card) => {
    const editor = editorOf(card);
    const hass = makeMockHass();
    editor.hass = hass;
    expect(editor.hass).toBe(hass);
  });

  it.each(CARDS)(
    'the %s editor takes an absent hass, then one without devices',
    (card) => {
      const editor = editorOf(card);
      editor.hass = undefined;
      expect(editor.hass).toBeUndefined();
      const hass = makeMockHass();
      Reflect.deleteProperty(hass, 'devices');
      editor.hass = hass;
      expect(editor.hass).toBe(hass);
    }
  );

  it('the tv editor hands hass to its source and action inputs', async () => {
    const editor = editorOf('tv');
    const hass = makeMockHass();
    editor.setConfig({
      type: 'custom:sci-fi-tv',
      entity: 'media_player.tv',
    } as any);
    editor.hass = hass;
    document.body.appendChild(editor);
    await editor.updateComplete;
    const inputs = [
      ...editor.shadowRoot!.querySelectorAll<any>(
        'sf-editor-source-list, sf-editor-action'
      ),
    ];
    expect(inputs.length).toBeGreaterThan(1);
    for (const input of inputs) expect(input.hass).toBe(hass);
  });
});
