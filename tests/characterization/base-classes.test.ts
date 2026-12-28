// @vitest-environment happy-dom
/**
 * What the base classes give every card and every card editor: the error card, the event of an
 * edited config, and the two languages.
 */
import {msg} from '@lit/localize';
import {type TemplateResult, html} from 'lit';
import {customElement} from 'lit/decorators.js';
import {
  type MockInstance,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {getLocale, setLocale} from '../../src/locales/localization.js';
import type {SciFiBaseConfig} from '../../src/types/config.js';
import type {HomeAssistantExt} from '../../src/types/ha.js';
import {SciFiBaseCard} from '../../src/utils/base-card.js';
import {SciFiBaseEditor} from '../../src/utils/base-editor.js';

@customElement('probe-card')
class ProbeCard extends SciFiBaseCard {
  /** What drawing the card fails with; the declared type is Error, a script may throw a text. */
  failure: Error | undefined;
  ids: string[] = [];

  protected override getConfiguredEntities(): string[] {
    return this.ids;
  }

  protected override renderCard(): TemplateResult {
    if (this.failure !== undefined) throw this.failure;
    return html`<p>drawn</p>`;
  }
}

@customElement('probe-editor')
class ProbeEditor extends SciFiBaseEditor {
  change(config: SciFiBaseConfig): void {
    this._dispatchChange(config);
  }

  protected override renderEditor(): TemplateResult {
    return html`<p>editor</p>`;
  }
}

const config = {type: 'custom:probe-card'};
const hassWith = (...ids: string[]): HomeAssistantExt =>
  ({
    states: Object.fromEntries(
      ids.map((id) => [id, {entity_id: id, state: 'on', attributes: {}}])
    ),
  }) as unknown as HomeAssistantExt;

const shown = (el: ProbeCard): string =>
  el.shadowRoot!.textContent!.replace(/\s+/g, ' ').trim();

let error: MockInstance;

beforeEach(async () => {
  error = vi.spyOn(console, 'error').mockImplementation(() => {});
  await setLocale('en');
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

async function mount(
  set: Partial<ProbeCard>,
  withConfig = true
): Promise<ProbeCard> {
  const el = document.createElement('probe-card') as ProbeCard;
  if (withConfig) el.setConfig(config);
  Object.assign(el, set);
  document.body.appendChild(el);
  await settled(el);
  return el;
}

async function settled(el: ProbeCard): Promise<void> {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
}

describe('the error card', () => {
  it.each([
    [new Error('boom'), 'boom'],
    ['a text' as unknown as Error, 'a text'],
  ])(
    'says why a card could not be drawn, and writes it once to the console: %o',
    async (failure, said) => {
      const el = await mount({hass: hassWith(), failure});
      expect(shown(el)).toBe(`⚠️ ${said}`);
      const card = el.shadowRoot!.querySelector('ha-card > .sf-error-card')!;
      expect(card.getAttribute('role')).toBe('status');
      expect(
        card.querySelector('.sf-error-icon')!.getAttribute('aria-hidden')
      ).toBe('true');
      expect(card.querySelector('.sf-error-message')!.textContent).toBe(said);
      expect(error.mock.calls).toEqual([
        ['[PROBE-CARD] Render error:', failure],
      ]);
    }
  );

  it('leaves once the card can be drawn', async () => {
    const el = await mount({hass: hassWith(), failure: new Error('boom')});
    el.failure = undefined;
    el.requestUpdate();
    await settled(el);
    expect(shown(el)).toBe('drawn');
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('asks for the configuration that is missing, once Home Assistant is there', async () => {
    expect(shown(await mount({hass: hassWith()}, false))).toBe(
      '⚠️ Card setup required: configuration is missing.'
    );
    expect(shown(await mount({}))).toBe('');
    expect(shown(await mount({}, false))).toBe('');
    expect(error).not.toHaveBeenCalled();
  });

  it('names the entities it does not find, when it finds none of them', async () => {
    expect(
      shown(await mount({hass: hassWith(), ids: ['light.a', 'light.b']}))
    ).toBe('⚠️ Entity not found: light.a, light.b');
    expect(shown(await mount({hass: hassWith(), ids: ['light.a']}))).toBe(
      '⚠️ Entity not found: light.a'
    );
    expect(
      shown(
        await mount({hass: hassWith('light.a'), ids: ['light.a', 'light.b']})
      )
    ).toBe('drawn');
    expect(shown(await mount({hass: hassWith(), ids: []}))).toBe('drawn');
    expect(error).not.toHaveBeenCalled();
  });
});

describe('an edited config', () => {
  it('leaves the editor whole, in one event that crosses the shadow roots', () => {
    const el = document.createElement('probe-editor') as ProbeEditor;
    el.setConfig({...config, header_message: 'before'});
    const events: CustomEvent[] = [];
    const seen: SciFiBaseConfig[] = [];
    el.addEventListener('config-changed', (event) => {
      events.push(event as CustomEvent);
      seen.push(el.config);
    });
    const edited = {...config, header_message: 'after'};
    el.change(edited);
    expect(events).toHaveLength(1);
    expect(events[0]!.detail).toEqual({config: edited});
    expect([events[0]!.bubbles, events[0]!.composed]).toEqual([true, true]);
    expect(seen).toEqual([edited]);
  });
});

describe('the languages', () => {
  it('go from English to French and back', async () => {
    const label = (): string => msg('Refresh logs');
    expect([getLocale(), label()]).toEqual(['en', 'Refresh logs']);
    await setLocale('fr');
    expect(getLocale()).toBe('fr');
    expect(label()).not.toBe('Refresh logs');
    await setLocale('en');
    expect([getLocale(), label()]).toEqual(['en', 'Refresh logs']);
  });
});
