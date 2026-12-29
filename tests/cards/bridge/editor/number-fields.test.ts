// @vitest-environment happy-dom
/** The number fields of the bridge editor, typed in as a person does. */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import '../../../../src/cards/bridge/sci-fi-bridge-editor.js';

import type {SciFiBridgeConfig} from '../../../../src/cards/bridge/config.js';
import type {SciFiBridgeEditor} from '../../../../src/cards/bridge/sci-fi-bridge-editor.js';
import type {SfEditorInput} from '../../../../src/components/editor-inputs/sf-editor-input.js';
import {setLocale} from '../../../../src/locales/localization.js';
import {makeMockHass} from '../../../fixtures/mock-hass.js';
import {typeInto} from '../../../helpers/controls.js';

const CONFIG = {
  type: 'custom:sci-fi-bridge',
  automations: {
    items: [
      {
        entity: 'input_number.a',
        name: 'Level',
        type: 'slider',
        min: 5,
        max: 50,
        step: 3,
      },
    ],
  },
  stove: {
    pellet_quantity: '',
    pellet_stock: '',
    status: '',
    low_threshold: 0.2,
  },
} as SciFiBridgeConfig;

/** The editor on the page, given back each config it sends, as Home Assistant does. */
async function openEditor() {
  const editor = document.createElement(
    'sci-fi-bridge-editor'
  ) as SciFiBridgeEditor;
  const sent: SciFiBridgeConfig[] = [];
  editor.addEventListener('config-changed', (e) => {
    const {config} = (e as CustomEvent<{config: SciFiBridgeConfig}>).detail;
    sent.push(config);
    editor.setConfig(config);
  });
  editor.setConfig(CONFIG);
  editor.hass = makeMockHass({language: 'en'});
  document.body.appendChild(editor);
  await editor.updateComplete;
  const field = (label: string): SfEditorInput =>
    [
      ...editor.shadowRoot!.querySelectorAll<SfEditorInput>('sf-editor-input'),
    ].find((input) => input.label === label)!;
  const redrawn = async (label: string) => {
    await editor.updateComplete;
    await field(label).updateComplete;
  };
  const type = async (label: string, text: string) => {
    typeInto(field(label), text);
    await redrawn(label);
    return sent[sent.length - 1]!;
  };
  return {field, redrawn, sent, type};
}

describe('O6: a number field of the bridge editor', () => {
  beforeEach(() => setLocale('en'));
  afterEach(() => document.body.replaceChildren());

  it.each([
    ['Min', '0', (c: SciFiBridgeConfig) => c.automations!.items[0]!, 'min'],
    ['Max', '100', (c: SciFiBridgeConfig) => c.automations!.items[0]!, 'max'],
    ['Step', '1', (c: SciFiBridgeConfig) => c.automations!.items[0]!, 'step'],
    [
      'Pellet low threshold (0.0–1.0)',
      '0.3',
      (c: SciFiBridgeConfig) => c.stove!,
      'low_threshold',
    ],
  ])(
    '%s, emptied, leaves the config and shows %s in grey',
    async (label, fallback, holder, key) => {
      const {field, type} = await openEditor();
      const saved = JSON.parse(
        JSON.stringify(await type(label, ''))
      ) as SciFiBridgeConfig;
      expect(holder(saved)).not.toHaveProperty(key);
      const input = field(label).shadowRoot!.querySelector('input')!;
      expect(input.value).toBe('');
      expect(input.placeholder).toBe(fallback);

      expect(holder(await type(label, '7'))).toHaveProperty(key, 7);
    }
  );

  it.each([
    // The point is on screen, but the browser reads « 0 » once the digit after it is erased.
    ['0.', '0', '0.05', 0.05],
    ['-0', '-0', '-0.5', -0.5],
    ['1.0', '1.0', '1.05', 1.05],
  ])(
    'leaves « %s » on screen, on the way to another number',
    async (_, read, typed, saved) => {
      const {field, redrawn, sent} = await openEditor();
      const input = field('Min').shadowRoot!.querySelector('input')!;
      const written: string[] = [];
      let text = read;
      Object.defineProperty(input, 'value', {
        get: () => text,
        set: (value: string) => void written.push((text = value)),
      });
      for (text of [read, typed]) {
        input.dispatchEvent(new Event('input'));
        await redrawn('Min');
      }
      expect(written).toEqual([]);
      expect(sent[1]!.automations!.items[0]!.min).toBe(saved);
    }
  );

  it('shows the number the config takes from elsewhere', async () => {
    const {field} = await openEditor();
    const min = field('Min');
    typeInto(min, '8');
    min.value = '12';
    await min.updateComplete;
    expect(min.shadowRoot!.querySelector('input')!.value).toBe('12');
  });

  it('raises the label over the number in grey', async () => {
    const {field, type} = await openEditor();
    await type('Min', '');
    expect(
      field('Min').shadowRoot!.querySelector('.container')!.classList
    ).toContain('has-value');
  });

  it('sends nothing while the number is half typed', async () => {
    const {field, sent, type} = await openEditor();
    await type('Min', '0');
    const input = field('Min').shadowRoot!.querySelector('input')!;
    // What a browser says of « 0. »: an empty value that is not a number.
    vi.spyOn(input, 'validity', 'get').mockReturnValue({
      badInput: true,
    } as ValidityState);
    typeInto(field('Min'), '');
    expect(sent).toHaveLength(1);
    expect(field('Min').value).toBe('0');
  });
});
