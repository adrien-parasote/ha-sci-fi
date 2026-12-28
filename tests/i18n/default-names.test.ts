// @vitest-environment happy-dom
/** The names a card or an editor gives by itself follow the language. */
import {afterEach, beforeEach, expect, it} from 'vitest';

import '../../src/sci-fi.js';

import {setLocale} from '../../src/locales/localization.js';
import {
  makeMockEntity,
  makeMockEntityEntry,
  makeMockHass,
} from '../fixtures/mock-hass.js';

beforeEach(() => setLocale('fr'));
afterEach(() => document.body.replaceChildren());

async function mount(
  tag: string,
  config: Record<string, unknown>
): Promise<any> {
  const el = document.createElement(tag) as any;
  el.setConfig({type: `custom:${tag.replace(/-editor$/, '')}`, ...config});
  el.hass = makeMockHass({
    entities: {
      'switch.pump': makeMockEntityEntry({
        entity_id: 'switch.pump',
        domain: 'switch',
        labels: ['water'],
      }),
    },
    states: {
      'media_player.tv': makeMockEntity({
        entity_id: 'media_player.tv',
        state: 'on',
      }),
      'switch.pump': makeMockEntity({entity_id: 'switch.pump', state: 'off'}),
    },
  });
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

it.each([
  ['sci-fi-water-management', {}, 'Gestion de l’eau'],
  ['sci-fi-tv', {entity: 'media_player.tv'}, 'Sortie d’orbite'],
  [
    'sci-fi-tv',
    {entity: 'media_player.tv', sources: [{action: 'x'}]},
    'Source 1',
  ],
  [
    'sci-fi-vacuum-editor',
    {
      vacuums: [
        {entity: '', shortcuts: {description: [{name: '', segments: []}]}},
      ],
    },
    'Aspirateur 1',
  ],
  [
    'sci-fi-vacuum-editor',
    {
      vacuums: [
        {entity: '', shortcuts: {description: [{name: '', segments: []}]}},
      ],
    },
    'Raccourci 1',
  ],
])('%s: %o reads in French', async (tag, config, text) => {
  expect((await mount(tag, config)).shadowRoot.textContent).toContain(text);
});

it.each([
  ['sci-fi-vehicles-editor', {vehicles: [{id: ''}]}, 'Véhicule 1'],
  ['sci-fi-plugs-editor', {devices: [{entity_id: ''}]}, 'Appareil 1'],
])('%s names an entry without a name in French', async (tag, config, title) => {
  const el = await mount(tag, config);
  expect(
    [...el.shadowRoot.querySelectorAll('sf-editor-accordion')].map(
      (a: any) => a.title
    )
  ).toContain(title);
});

it('the chart kinds of the weather editor read in French and are saved as their key', async () => {
  const el = await mount('sci-fi-weather-editor', {
    weather_entity: 'weather.home',
    chart_first_kind_to_render: 'wind_speed',
  });
  const dropdown = el.shadowRoot.querySelector('sf-editor-dropdown');
  expect(dropdown.items).toEqual([
    'Température',
    'Précipitations',
    'Vitesse du vent',
  ]);
  expect(dropdown.value).toBe('Vitesse du vent');
  const saved: string[] = [];
  el.addEventListener('config-changed', (e: any) =>
    saved.push(e.detail.config.chart_first_kind_to_render)
  );
  for (const value of dropdown.items) {
    dropdown.dispatchEvent(
      new CustomEvent('input-update', {
        bubbles: true,
        composed: true,
        detail: {id: 'x', kind: 'chart', value},
      })
    );
  }
  expect(saved).toEqual(['temperature', 'precipitation', 'wind']);
});

it('a new tile is named in French', async () => {
  const el = await mount('sci-fi-hexa-tiles-editor', {tiles: []});
  let names: string[] = [];
  el.addEventListener('config-changed', (e: any) => {
    names = e.detail.config.tiles.map((t: any) => t.name);
  });
  el._addTile();
  expect(names).toEqual(['Lumières']);
});

it('a new source is named in French', () => {
  const list = document.createElement('sf-editor-source-list') as any;
  let names: string[] = [];
  list.addEventListener('input-update', (e: any) => {
    names = e.detail.value.map((s: any) => s.name);
  });
  list._addSource();
  expect(names).toEqual(['Nouvelle source']);
});

it.each(['constructor', '__proto__', 'toString', 'unknown'])(
  'the weather editor shows no chart kind for %s',
  async (kind) => {
    const el = await mount('sci-fi-weather-editor', {
      weather_entity: 'weather.home',
      chart_first_kind_to_render: kind,
    });
    expect(el.shadowRoot.querySelector('sf-editor-dropdown').value).toBe('');
  }
);
