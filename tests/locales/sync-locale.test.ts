// @vitest-environment happy-dom
import {html} from 'lit';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {getLocale, setLocale} from '../../src/locales/localization.js';
import * as locale from '../../src/locales/sync-locale.js';
import {SciFiBaseCard} from '../../src/utils/base-card.js';
import {SciFiBaseEditor} from '../../src/utils/base-editor.js';

import '../../src/cards/water/sci-fi-water-management.js';

import {makeMockHass} from '../fixtures/mock-hass.js';

vi.mock('../../src/locales/sync-locale.js', async (original) => {
  const actual =
    await original<typeof import('../../src/locales/sync-locale.js')>();
  return {syncLocale: vi.fn(actual.syncLocale)};
});

customElements.define(
  'sync-locale-card',
  class extends SciFiBaseCard {
    protected renderCard() {
      return html``;
    }
  }
);
customElements.define(
  'sync-locale-editor',
  class extends SciFiBaseEditor {
    protected renderEditor() {
      return html``;
    }
  }
);

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the language of Home Assistant', () => {
  afterEach(async () => {
    document.body.replaceChildren();
    await setLocale('fr');
  });

  it.each(['sync-locale-card', 'sync-locale-editor'])(
    '%s hands its hass to the one shared function',
    (tag) => {
      const hass = makeMockHass();
      vi.mocked(locale.syncLocale).mockClear();
      (document.createElement(tag) as any).hass = hass;
      expect(locale.syncLocale).toHaveBeenCalledExactlyOnceWith(hass);
    }
  );

  it.each([
    ['fr', 'en', 'fr'],
    ['fr-CA', 'en', 'fr'],
    ['FR', 'en', 'fr'],
    ['de', 'fr', 'en'],
    ['', 'fr', 'en'],
    [undefined, 'fr', 'fr'],
  ] as const)(
    'language %s, from %s, gives %s',
    async (language, before, after) => {
      await setLocale(before);
      locale.syncLocale({...makeMockHass(), locale: {language}} as any);
      await settle();
      expect(getLocale()).toBe(after);
    }
  );

  it('an absent hass changes nothing', () => {
    expect(() => locale.syncLocale(undefined)).not.toThrow();
    expect(getLocale()).toBe('fr');
  });

  it('the water card follows it when it is alone on the view', async () => {
    await setLocale('en');
    const el = document.createElement('sci-fi-water-management') as any;
    el.setConfig({type: 'custom:sci-fi-water-management'});
    el.hass = makeMockHass({floors: {}, language: 'fr'});
    document.body.appendChild(el);
    await settle();
    await el.updateComplete;
    expect(el.shadowRoot.textContent).toContain('Aucun étage configuré');
  });
});
