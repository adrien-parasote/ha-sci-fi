/**
 * A Home Assistant page holding one card of the workbench, or its editor, and the outline of what
 * it draws: the tags, the attributes and the texts, shadow roots included. The test imports the cards itself.
 */
import {vi} from 'vitest';

import {CARDS} from '../../dev/cards/_registry.js';
import {buildMockHass} from '../../dev/modules/mock-hass.js';
import {setLocale} from '../../src/locales/localization.js';

// The workbench dates its daily forecast when it is imported: on a Sunday, whatever the day of the run.
vi.hoisted(() =>
  vi.useFakeTimers({toFake: ['Date'], now: new Date(2026, 5, 14, 12)})
);
vi.useRealTimers();

export interface Workbench {
  readonly tag: string;
  readonly type?: string;
  readonly config: Record<string, unknown>;
  readonly scenarios: Record<string, Record<string, unknown>>;
}
export type Card = HTMLElement & {
  hass: unknown;
  updateComplete: Promise<unknown>;
  setConfig(config: unknown): void;
};

const NOW = new Date(2026, 5, 15, 12);
const SKIPPED = new Set(['STYLE', 'SCRIPT']);

function openTag(el: Element): string {
  const attributes = [...el.attributes]
    .filter(({name}) => name !== 'style')
    .map(({name, value}) =>
      value === '' ? name : `${name}="${value.replace(/\s+/g, ' ').trim()}"`
    );
  return [el.localName, ...attributes].join(' ');
}

function outline(node: Node, depth = 0): string[] {
  const pad = '  '.repeat(depth);
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
    return text === '' ? [] : [`${pad}"${text}"`];
  }
  if (!(node instanceof Element) || SKIPPED.has(node.tagName.toUpperCase()))
    return [];
  const line = `${pad}<${openTag(node)}>`;
  if (node.localName === 'svg') return [line];
  const children = [...(node.shadowRoot?.childNodes ?? []), ...node.childNodes];
  return [line, ...children.flatMap((child) => outline(child, depth + 1))];
}

export const drawn = (el: Element): string =>
  outline(el).join('\n').replace(/\d+/g, '#');

export const settle = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(30);
};

export async function mount(
  card: Workbench,
  scenario: Record<string, unknown>
): Promise<Card> {
  const el = document.createElement(card.tag) as Card;
  el.setConfig(scenario._config ?? card.config);
  el.hass = buildMockHass(scenario, 'en');
  document.body.appendChild(el);
  await settle();
  return el;
}

/** `ha-icon` registered, a fixed clock, no chance, in English. */
export async function setUpPage(): Promise<void> {
  if (!customElements.get('ha-icon')) {
    customElements.define(
      'ha-icon',
      class extends HTMLElement {
        set icon(name: string) {
          this.setAttribute('icon', name);
        }
      }
    );
  }
  vi.useFakeTimers({now: NOW});
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  await setLocale('en');
}

export const cards = Object.entries(
  CARDS as unknown as Record<string, Workbench>
).filter(([, card]) => card.type !== 'iconpicker');
