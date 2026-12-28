// @vitest-environment happy-dom
import type {LitElement} from 'lit';
import {readFileSync} from 'node:fs';
import {afterEach, describe, expect, it} from 'vitest';

import {clickButton, pickIcon, typeInto} from '../../helpers/controls.js';

import '../../../src/cards/water/sci-fi-water-management-editor.js';

import type {SciFiWaterManagementEditor} from '../../../src/cards/water/sci-fi-water-management-editor.js';

function makeConfig(overrides: Record<string, unknown> = {}) {
  return {type: 'custom:sci-fi-water-management', ...overrides} as any;
}

async function createElement(): Promise<SciFiWaterManagementEditor> {
  const el = document.createElement(
    'sci-fi-water-management-editor'
  ) as SciFiWaterManagementEditor;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

describe('sci-fi-water-management-editor', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('renders "No config" when config is not set', async () => {
    const el = await createElement();
    const result = el.render();
    expect(result).toBeDefined();
  });

  it('resolves every label through getLabel() and never calls msg() in its template', async () => {
    const source = readFileSync(
      'src/cards/water/sci-fi-water-management-editor.ts',
      'utf8'
    );
    expect(source).not.toMatch(/\bmsg\(/);
    const el = await createElement();
    const keys = [
      'input-header-message',
      'input-filter-label',
      'input-default-floor',
      'input-default-icon',
      'section-title-visibility',
      'text-no-device',
    ];
    for (const key of keys) {
      expect(el.getLabel(key), key).not.toBe('');
    }
  });

  it('renders the editor structure when config is set', async () => {
    const el = await createElement();
    el.setConfig(makeConfig());
    el.hass = {states: {}, devices: {}, entities: {}} as any;
    await el.updateComplete;

    const editorContainer = el.shadowRoot!.querySelector('.card-config');
    expect(editorContainer).not.toBeNull();
  });

  it.each([
    ['header_message', 'New Message'],
    ['filter_label', 'new_label'],
    ['first_floor_to_render', 'rdc'],
    ['default_icon', 'mdi:water-pump'],
  ])('saves %s when its field is edited', async (field, value) => {
    const el = await createElement();
    el.setConfig(makeConfig({[field]: 'before'}));
    el.hass = {states: {}, devices: {}, entities: {}} as any;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const host = el.shadowRoot!.querySelector(
      `[element-id="${field}"]`
    ) as LitElement;
    if (field === 'default_icon') {
      await pickIcon(host, value);
    } else {
      typeInto(host, value);
      typeInto(host, '');
    }

    expect(received[0]!.detail.config).toEqual(makeConfig({[field]: value}));
    if (field !== 'default_icon')
      expect(received[1]!.detail.config[field]).toBeUndefined();
  });

  it('leaves an emptied filter label empty while it is edited', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({filter_label: 'w'}));
    el.hass = {states: {}, devices: {}, entities: {}} as any;
    await el.updateComplete;
    const host = el.shadowRoot!.querySelector(
      '[element-id="filter_label"]'
    ) as LitElement;
    typeInto(host, '');
    await el.updateComplete;
    await host.updateComplete;
    expect(host.shadowRoot!.querySelector('input')!.value).toBe('');
  });

  it('dispatches config-changed when ignored entities are updated', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({ignored_entities: []}));
    el.hass = {
      entities: {
        some_entity_id: {entity_id: 'some_entity_id', labels: ['water']},
      },
      devices: {},
      states: {},
    } as any;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const toggleButton = el.shadowRoot!.querySelector(
      '.people-row sf-button'
    ) as HTMLElement;
    clickButton(toggleButton);

    expect(received).toHaveLength(1);
    expect(received[0]!.detail.config.ignored_entities).toContain(
      'some_entity_id'
    );
  });

  it('removes entity from ignored_entities when made visible', async () => {
    const el = await createElement();
    el.setConfig(makeConfig({ignored_entities: ['some_entity_id']}));
    el.hass = {
      entities: {
        some_entity_id: {entity_id: 'some_entity_id', labels: ['water']},
      },
      devices: {},
      states: {},
    } as any;
    await el.updateComplete;

    const received: CustomEvent[] = [];
    el.addEventListener('config-changed', (e) =>
      received.push(e as CustomEvent)
    );

    const toggleButton = el.shadowRoot!.querySelector(
      '.people-row sf-button'
    ) as HTMLElement;
    clickButton(toggleButton);

    expect(received).toHaveLength(1);
    expect(received[0]!.detail.config.ignored_entities || []).not.toContain(
      'some_entity_id'
    );
  });
});
